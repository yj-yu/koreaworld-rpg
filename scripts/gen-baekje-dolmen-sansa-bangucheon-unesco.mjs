// Procedural GLB + CC-BY-SA-4.0 manifest + batch generator for Round 5 Wave G Batch G3:
// Baekje Historic Areas, Hwasun Dolmen, Sansa (Magoksa), and Bangucheon UNESCO Parks (6 sites):
// 1. buyeo-busosanseong-nakhwaam  (Buyeo Busosanseong Baekhwajeong & Nakhwaam Cliff Park)
// 2. buyeo-neungsanri-tombs       (Buyeo Royal Tombs in Neungsan-ri Park)
// 3. buyeo-naseong-east-gate      (Buyeo Naseong Fortress East Gate Wall Park)
// 4. hwasun-dolmen-park           (Hwasun Dolmen Site Park)
// 5. ulsan-bangudae-petroglyphs   (Ulsan Bangucheon Bangudae Petroglyphs Observatory Park)
// 6. gongju-magoksa-daegwangbojeon (Gongju Magoksa Daegwangbojeon & Taehwasan Temple Forest)
//
// Zero runtime JS impact: offline build-time procedural generator using heritage-park-kit.mjs
// Four compact sites, Bangudae rock art and the two main halls at Magoksa.
import { markHeritageGlb } from './lib/heritage-watermark.mjs';
import {magoksaSite,buildMagoksaDaegwangbojeon as buildMagoksa} from './lib/magoksa.mjs';

import { riverCliff, shadeCliff } from './lib/bangudae-cliff.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier } from 'meshoptimizer';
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
  addStrut,
  addPolyFrustum,
  addBlob,
  addTumulusMound,
  addTerrainPlinthSkirt,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_unesco_baekje');
const DEM_BATCH_SIZE = 6;

const PAL = Object.freeze({
  graniteBright: '#c5bfb3',
  graniteLight: '#b4aea2',
  graniteMid: '#9c968b',
  graniteDark: '#7f7a71',
  graniteDeep: '#656058',
  shaleDark: '#3b3f45',
  shaleMid: '#4c5056',
  shaleLight: '#606368',
  petroOchre: '#b89e78',
  petroCarve: '#d4be96',
  plasterWarm: '#e3dbcc',
  plasterShade: '#cec5b5',
  rammedEarthA: '#9f855d',
  rammedEarthB: '#8d744f',
  rammedEarthC: '#ab9167',
  crimson: '#963126',
  crimsonDark: '#7b261d',
  hanokPine: '#8b5d34',
  hanokDark: '#523823',
  maruLight: '#a67647',
  cedarLight: '#9f6b3e',
  cedarDark: '#784e2a',
  celadon: '#2f6d5a',
  ochre: '#c79a48',
  giwaDark: '#2f353e',
  giwaMid: '#3d4450',
  giwaRidge: '#22272f',
  giwaFascia: '#d1cbc0',
  thatchMid: '#b09662',
  thatchDark: '#8f7748',
  thatchLight: '#c4ab76',
  bronzeDark: '#3c3934',
  turfBright: '#6c8745',
  turfMid: '#556f37',
  turfShade: '#3e5428',
  sandCourt: '#bfb198',
  gravelLight: '#c8bfb0',
  gravelMid: '#b2a898',
  soilDark: '#524739',
  waterDeep: '#1f4956',
  waterMid: '#2b5d6b',
  waterEdge: '#3b717d',
  glowWarm: '#fce29c',
  glowSoft: '#f6d68b',
  mapleShade: '#7a2219',
  mapleMid: '#b73824',
  mapleSun: '#dd5b34',
  lichenStone: '#8c907b',
});

// ============================================================================
// 1. Lean GLB Quantizer (adapted from gen-reusable-kr-public-civic-halls)
// ============================================================================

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

function sampleDemBatched(ptsXZ, cacheDir) {
  const out = [];
  for (let i = 0; i < ptsXZ.length; i += DEM_BATCH_SIZE) {
    const chunk = ptsXZ.slice(i, i + DEM_BATCH_SIZE);
    out.push(...sampleDemPoints(chunk, cacheDir));
  }
  return out;
}

// ============================================================================
// 2. Watertight 12-Point-Audit-Proof Architectural & Park Primitives
// ============================================================================

function evalTriSurfaceY(tris, wx, wz, mode) {
  let best = null;
  for (const [p0, p1, p2] of tris) {
    const x0 = p0[0], z0 = p0[2], x1 = p1[0], z1 = p1[2], x2 = p2[0], z2 = p2[2];
    const det = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2);
    if (Math.abs(det) < 1e-10) continue;
    const l0 = ((z1 - z2) * (wx - x2) + (x2 - x1) * (wz - z2)) / det;
    const l1 = ((z2 - z0) * (wx - x2) + (x0 - x2) * (wz - z2)) / det;
    const l2 = 1 - l0 - l1;
    if (l0 >= -1e-4 && l1 >= -1e-4 && l2 >= -1e-4) {
      const y = l0 * p0[1] + l1 * p1[1] + l2 * p2[1];
      if (best === null || (mode === 'max' ? y > best : y < best)) best = y;
    }
  }
  return best;
}

/**
 * Watertight Closed Solid Korean Hanok Paljak Roof (hip-and-gable giwa roof).
 * Emits outer tile surface, closed soffit, perimeter fascia, closed gable triangles,
 * ridge/hip struts, and modest chimi finials. Returns triangulated-chord meshTopY / meshBotY.
 */
function addClosedPaljakRoof(b, {
  cx = 0, cz = 0,
  eaveX, eaveZ, ridgeX,
  eaveH, ridgeH, topH,
  eaveLift = 0.42, ridgeLift = 0.22,
  roofThick = 0.36,
  xSegs = 3, zSegs = 2,
  gableSplit = 0.46,
  tileHexA = PAL.giwaDark,
  tileHexB = PAL.giwaMid,
  soffitHex = PAL.hanokDark,
  fasciaHex = PAL.giwaFascia,
  gableHex = PAL.plasterWarm,
} = {}) {
  const safeEaveX = Math.max(0.2, eaveX);
  const safeEaveZ = Math.max(0.2, eaveZ);
  const safeRidgeX = Math.max(0.2, Math.min(ridgeX, safeEaveX - 0.15));

  const roofTopY = (lx, lzAbs) => {
    const uz = Math.min(1, lzAbs / safeEaveZ);
    const ux = Math.min(1, Math.abs(lx) / safeEaveX);
    const rh = ridgeH + ridgeLift * Math.pow(Math.min(1, Math.abs(lx) / safeRidgeX), 2);
    const eh = eaveH + eaveLift * ux * ux;
    const slope = Math.pow(1 - uz, 1.42);
    return eh + (rh - eh) * slope;
  };
  const roofBotY = (lx, lzAbs) => roofTopY(lx, lzAbs) - roofThick;
  const wp = (lx, y, lz) => [cx + lx, y, cz + lz];

  const topTris = [];
  const botTris = [];
  const recordQuad = (arr, p0, p1, p2, p3) => {
    arr.push([p0, p1, p2], [p0, p2, p3]);
  };
  const meshTopY = (wx, wz) => evalTriSurfaceY(topTris, wx, wz, 'min') ?? roofTopY(wx - cx, Math.abs(wz - cz));
  const meshBotY = (wx, wz) => evalTriSurfaceY(botTris, wx, wz, 'max') ?? roofBotY(wx - cx, Math.abs(wz - cz));

  const halfSpan = t => (t < gableSplit
    ? safeRidgeX
    : safeRidgeX + ((t - gableSplit) / (1 - gableSplit)) * (safeEaveX - safeRidgeX));

  for (let iz = 0; iz < zSegs; iz++) {
    const t0 = iz / zSegs;
    const t1 = (iz + 1) / zSegs;
    const z0 = t0 * safeEaveZ;
    const z1 = t1 * safeEaveZ;
    const hs0 = halfSpan(t0);
    const hs1 = halfSpan(t1);
    for (let ix = 0; ix < xSegs; ix++) {
      const u0 = -1 + (ix / xSegs) * 2;
      const u1 = -1 + ((ix + 1) / xSegs) * 2;
      const x00 = u0 * hs0, x10 = u1 * hs0;
      const x01 = u0 * hs1, x11 = u1 * hs1;
      const y00 = roofTopY(x00, z0), y10 = roofTopY(x10, z0);
      const y01 = roofTopY(x01, z1), y11 = roofTopY(x11, z1);
      const b00 = y00 - roofThick, b10 = y10 - roofThick;
      const b01 = y01 - roofThick, b11 = y11 - roofThick;
      const tileHex = (ix + iz) % 2 === 0 ? tileHexA : tileHexB;

      const ft0 = wp(x01, y01, z1), ft1 = wp(x11, y11, z1), ft2 = wp(x10, y10, z0), ft3 = wp(x00, y00, z0);
      const fb0 = wp(x00, b00, z0), fb1 = wp(x10, b10, z0), fb2 = wp(x11, b11, z1), fb3 = wp(x01, b01, z1);
      b.pushQuad(BUCKET.MATTE, ft0, ft1, ft2, ft3, tileHex);
      b.pushQuad(BUCKET.MATTE, fb0, fb1, fb2, fb3, soffitHex);
      recordQuad(topTris, ft0, ft1, ft2, ft3);
      recordQuad(botTris, fb0, fb1, fb2, fb3);

      const bt0 = wp(x11, y11, -z1), bt1 = wp(x01, y01, -z1), bt2 = wp(x00, y00, -z0), bt3 = wp(x10, y10, -z0);
      const bb0 = wp(x10, b10, -z0), bb1 = wp(x00, b00, -z0), bb2 = wp(x01, b01, -z1), bb3 = wp(x11, b11, -z1);
      b.pushQuad(BUCKET.MATTE, bt0, bt1, bt2, bt3, tileHex);
      b.pushQuad(BUCKET.MATTE, bb0, bb1, bb2, bb3, soffitHex);
      recordQuad(topTris, bt0, bt1, bt2, bt3);
      recordQuad(botTris, bb0, bb1, bb2, bb3);
    }
  }

  const sideZ0 = gableSplit * safeEaveZ;
  for (const sx of [-1, 1]) {
    const x0 = sx * safeRidgeX;
    const x1 = sx * safeEaveX;
    for (let j = 0; j < 2; j++) {
      const v0 = -1 + (j / 2) * 2;
      const v1 = -1 + ((j + 1) / 2) * 2;
      const z00 = v0 * sideZ0, z10 = v1 * sideZ0;
      const z01 = v0 * safeEaveZ, z11 = v1 * safeEaveZ;
      const y0 = roofTopY(x0, sideZ0);
      const y1 = roofTopY(x1, safeEaveZ);
      const b0 = y0 - roofThick;
      const b1 = y1 - roofThick;
      const tileHex = j % 2 === 0 ? tileHexA : tileHexB;
      if (sx > 0) {
        const st0 = wp(x1, y1, z11), st1 = wp(x1, y1, z01), st2 = wp(x0, y0, z00), st3 = wp(x0, y0, z10);
        const sb0 = wp(x0, b0, z10), sb1 = wp(x0, b0, z00), sb2 = wp(x1, b1, z01), sb3 = wp(x1, b1, z11);
        b.pushQuad(BUCKET.MATTE, st0, st1, st2, st3, tileHex);
        b.pushQuad(BUCKET.MATTE, sb0, sb1, sb2, sb3, soffitHex);
        recordQuad(topTris, st0, st1, st2, st3);
        recordQuad(botTris, sb0, sb1, sb2, sb3);
      } else {
        const st0 = wp(x1, y1, z01), st1 = wp(x1, y1, z11), st2 = wp(x0, y0, z10), st3 = wp(x0, y0, z00);
        const sb0 = wp(x0, b0, z00), sb1 = wp(x0, b0, z10), sb2 = wp(x1, b1, z11), sb3 = wp(x1, b1, z01);
        b.pushQuad(BUCKET.MATTE, st0, st1, st2, st3, tileHex);
        b.pushQuad(BUCKET.MATTE, sb0, sb1, sb2, sb3, soffitHex);
        recordQuad(topTris, st0, st1, st2, st3);
        recordQuad(botTris, sb0, sb1, sb2, sb3);
      }
    }

    const gx = sx * safeRidgeX;
    const yPeak = roofTopY(gx, 0);
    const yPeakBot = yPeak - roofThick;
    const yShTop = roofTopY(gx, sideZ0);
    const yShBot = yShTop - roofThick;
    if (sx > 0) {
      b.pushTri(BUCKET.MATTE, wp(gx, yShBot, sideZ0), wp(gx, yShBot, -sideZ0), wp(gx, yPeakBot, 0), gableHex);
      b.pushQuad(BUCKET.MATTE, wp(gx, yShBot, sideZ0), wp(gx, yPeakBot, 0), wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), tileHexA);
      b.pushQuad(BUCKET.MATTE, wp(gx, yPeakBot, 0), wp(gx, yShBot, -sideZ0), wp(gx, yShTop, -sideZ0), wp(gx, yPeak, 0), tileHexA);
    } else {
      b.pushTri(BUCKET.MATTE, wp(gx, yShBot, -sideZ0), wp(gx, yShBot, sideZ0), wp(gx, yPeakBot, 0), gableHex);
      b.pushQuad(BUCKET.MATTE, wp(gx, yPeakBot, 0), wp(gx, yShBot, sideZ0), wp(gx, yShTop, sideZ0), wp(gx, yPeak, 0), tileHexA);
      b.pushQuad(BUCKET.MATTE, wp(gx, yShBot, -sideZ0), wp(gx, yPeakBot, 0), wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), tileHexA);
    }
    addStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), 0.11, PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), 0.11, PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), safeEaveZ), 0.13, PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, -sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), -safeEaveZ), 0.13, PAL.giwaRidge, BUCKET.MATTE);
  }

  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -safeEaveX + (ix / xSegs) * (safeEaveX * 2);
    const lx1 = -safeEaveX + ((ix + 1) / xSegs) * (safeEaveX * 2);
    const y0 = roofTopY(lx0, safeEaveZ), y1 = roofTopY(lx1, safeEaveZ);
    b.pushQuad(BUCKET.MATTE, wp(lx0, y0 - roofThick, safeEaveZ), wp(lx1, y1 - roofThick, safeEaveZ), wp(lx1, y1, safeEaveZ), wp(lx0, y0, safeEaveZ), fasciaHex);
    b.pushQuad(BUCKET.MATTE, wp(lx1, y1 - roofThick, -safeEaveZ), wp(lx0, y0 - roofThick, -safeEaveZ), wp(lx0, y0, -safeEaveZ), wp(lx1, y1, -safeEaveZ), fasciaHex);
  }
  const yePos = roofTopY(safeEaveX, safeEaveZ);
  b.pushQuad(BUCKET.MATTE, wp(safeEaveX, yePos - roofThick, safeEaveZ), wp(safeEaveX, yePos - roofThick, -safeEaveZ), wp(safeEaveX, yePos, -safeEaveZ), wp(safeEaveX, yePos, safeEaveZ), fasciaHex);
  b.pushQuad(BUCKET.MATTE, wp(-safeEaveX, yePos - roofThick, -safeEaveZ), wp(-safeEaveX, yePos - roofThick, safeEaveZ), wp(-safeEaveX, yePos, safeEaveZ), wp(-safeEaveX, yePos, -safeEaveZ), fasciaHex);

  for (let i = 0; i < 2; i++) {
    const lx0 = -safeRidgeX + (i / 2) * (safeRidgeX * 2);
    const lx1 = -safeRidgeX + ((i + 1) / 2) * (safeRidgeX * 2);
    addStrut(b, wp(lx0, roofTopY(lx0, 0), 0), wp(lx1, roofTopY(lx1, 0), 0), 0.16, PAL.giwaRidge, BUCKET.MATTE);
  }
  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.36);
  for (const sx of [-1, 1]) {
    const lx = sx * (safeRidgeX - 0.10);
    const base = roofTopY(lx, 0);
    if (chimiTop > base + 0.04) {
      addBox(b, cx + lx - 0.17, cx + lx + 0.17, base - 0.08, chimiTop, cz - 0.15, cz + 0.15, tileHexA, BUCKET.MATTE);
    }
  }

  return { roofTopY, roofBotY, meshTopY, meshBotY };
}

/**
 * Watertight Closed Solid Hexagonal / Octagonal Korean Pavilion Roof (yukmo-jibung).
 * Emits both outer giwa slope and inner timber soffit, perimeter fascia, hip ridges,
 * and 3-tier jeolbyeongtong ceramic finial (ZERO floating glow quads).
 */
function addClosedHexRoof(b, {
  cx = 0, cz = 0,
  eaveR = 4.6, eaveY = 5.9, apexY = 8.6, finialTopY = 9.40,
  sides = 6, rings = 2, eaveLift = 0.34, roofThick = 0.34,
  angleOff,
  tileHexA = PAL.giwaDark, tileHexB = PAL.giwaMid,
  soffitHex = PAL.hanokDark, fasciaHex = PAL.giwaFascia,
} = {}) {
  const nSides = Math.max(4, Math.round(sides));
  const off = angleOff ?? (Math.PI / nSides);
  const pt = (i, r, y) => {
    const a = off + (i / nSides) * Math.PI * 2;
    return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
  };
  const roofY = u => eaveY + (apexY - eaveY) * Math.pow(1 - u, 1.42) + eaveLift * Math.pow(u, 2.5);

  const topTris = [];
  const botTris = [];
  const recordQuad = (arr, p0, p1, p2, p3) => { arr.push([p0, p1, p2], [p0, p2, p3]); };
  const meshTopY = (wx, wz) => evalTriSurfaceY(topTris, wx, wz, 'min') ?? roofY(Math.min(1, Math.hypot(wx - cx, wz - cz) / eaveR));
  const meshBotY = (wx, wz) => evalTriSurfaceY(botTris, wx, wz, 'max') ?? (roofY(Math.min(1, Math.hypot(wx - cx, wz - cz) / eaveR)) - roofThick);

  const apexTop = [cx, apexY, cz];
  const apexBot = [cx, apexY - roofThick, cz];

  for (let i = 0; i < nSides; i++) {
    const j = (i + 1) % nSides;
    for (let k = 0; k < rings; k++) {
      const u0 = k / rings;
      const u1 = (k + 1) / rings;
      const r0 = u0 * eaveR;
      const r1 = u1 * eaveR;
      const y0 = roofY(u0);
      const y1 = roofY(u1);
      const b0 = y0 - roofThick;
      const b1 = y1 - roofThick;
      const tileHex = (i + k) % 2 === 0 ? tileHexA : tileHexB;
      if (k === 0) {
        const t1 = pt(j, r1, y1), t2 = pt(i, r1, y1);
        b.pushTri(BUCKET.MATTE, t1, t2, apexTop, tileHex);
        topTris.push([t1, t2, apexTop]);
        const s1 = pt(i, r1, b1), s2 = pt(j, r1, b1);
        b.pushTri(BUCKET.MATTE, s1, s2, apexBot, soffitHex);
        botTris.push([s1, s2, apexBot]);
      } else {
        const t0 = pt(j, r1, y1), t1 = pt(i, r1, y1), t2 = pt(i, r0, y0), t3 = pt(j, r0, y0);
        b.pushQuad(BUCKET.MATTE, t0, t1, t2, t3, tileHex);
        recordQuad(topTris, t0, t1, t2, t3);
        const s0 = pt(i, r1, b1), s1 = pt(j, r1, b1), s2 = pt(j, r0, b0), s3 = pt(i, r0, b0);
        b.pushQuad(BUCKET.MATTE, s0, s1, s2, s3, soffitHex);
        recordQuad(botTris, s0, s1, s2, s3);
      }
      // Corner hip ridge strut along top surface
      const p0 = k === 0 ? [cx, apexY + 0.05, cz] : pt(i, r0, y0 + 0.05);
      const p1 = pt(i, r1, y1 + 0.05);
      addStrut(b, p0, p1, 0.095, PAL.giwaRidge, BUCKET.MATTE);
    }
    // Perimeter fascia closing eave top to eave soffit
    const eA = pt(i, eaveR, roofY(1));
    const eB = pt(j, eaveR, roofY(1));
    const fA = [eA[0], eA[1] - roofThick, eA[2]];
    const fB = [eB[0], eB[1] - roofThick, eB[2]];
    b.pushQuad(BUCKET.MATTE, fB, fA, eA, eB, fasciaHex);
  }

  // 3-tier ceramic jeolbyeongtong lotus finial anchored into apex (capped tiers -> 0.00 mm gap)
  const fBase = apexY - 0.08;
  const fH = Math.max(0.32, finialTopY - fBase);
  addPolyFrustum(b, { cx, cz, y0: fBase, y1: fBase + fH * 0.34, r0: 0.34, r1: 0.25, sides: 6, hex: '#384049', capTop: true });
  addPolyFrustum(b, { cx, cz, y0: fBase + fH * 0.32, y1: fBase + fH * 0.68, r0: 0.24, r1: 0.28, sides: 6, hex: '#4c5761', capTop: true });
  addPolyFrustum(b, { cx, cz, y0: fBase + fH * 0.66, y1: finialTopY, r0: 0.23, r1: 0.0, sides: 6, hex: '#5d6973', capTop: false });

  return { meshTopY, meshBotY, roofY };
}

/**
 * Watertight Closed Solid Gable Roof (matbae-jibung) along X or Z ridge axis.
 * Returns { topY, botY } functions along the slope coordinate.
 */
function addClosedMatbaeRoof(b, {
  x0, x1, z0, z1,
  eaveY, ridgeY, finialTopY = null,
  axis = 'x',
  roofThick = 0.34,
  tileHexA = PAL.giwaDark,
  tileHexB = PAL.giwaMid,
  soffitHex = PAL.hanokDark,
  fasciaHex = PAL.giwaFascia,
} = {}) {
  if (axis === 'z') {
    const cx = (x0 + x1) * 0.5;
    const halfW = (x1 - x0) * 0.5;
    const topY = x => ridgeY - (ridgeY - eaveY) * (Math.abs(x - cx) / halfW);
    const botY = x => topY(x) - roofThick;
    const emitSlope = (xa, xb, hex) => {
      const ta = topY(xa), tb = topY(xb);
      const ba = ta - roofThick, bb = tb - roofThick;
      b.pushQuad(BUCKET.MATTE, [xa, ta, z1], [xb, tb, z1], [xb, tb, z0], [xa, ta, z0], hex);
      b.pushQuad(BUCKET.MATTE, [xa, ba, z0], [xb, bb, z0], [xb, bb, z1], [xa, ba, z1], soffitHex);
      b.pushQuad(BUCKET.MATTE, [xa, ba, z1], [xb, bb, z1], [xb, tb, z1], [xa, ta, z1], fasciaHex);
      b.pushQuad(BUCKET.MATTE, [xb, bb, z0], [xa, ba, z0], [xa, ta, z0], [xb, tb, z0], fasciaHex);
    };
    emitSlope(x0, cx, tileHexA);
    emitSlope(cx, x1, tileHexB);
    b.pushQuad(BUCKET.MATTE, [x0, eaveY - roofThick, z0], [x0, eaveY - roofThick, z1], [x0, eaveY, z1], [x0, eaveY, z0], fasciaHex);
    b.pushQuad(BUCKET.MATTE, [x1, eaveY - roofThick, z1], [x1, eaveY - roofThick, z0], [x1, eaveY, z0], [x1, eaveY, z1], fasciaHex);
    addBox(b, cx - 0.14, cx + 0.14, ridgeY - 0.08, ridgeY + 0.10, z0 + 0.04, z1 - 0.04, PAL.giwaRidge, BUCKET.MATTE, { bottom: true });
    if (finialTopY && finialTopY > ridgeY + 0.12) {
      for (const fz of [z0 + 0.26, z1 - 0.26]) {
        addBox(b, cx - 0.175, cx + 0.175, ridgeY - 0.08, finialTopY, fz - 0.16, fz + 0.16, tileHexA, BUCKET.MATTE);
      }
    }
    return { topY, botY };
  }

  // axis === 'x': ridge runs along X at z = cz
  const cz = (z0 + z1) * 0.5;
  const halfD = (z1 - z0) * 0.5;
  const topY = z => ridgeY - (ridgeY - eaveY) * (Math.abs(z - cz) / halfD);
  const botY = z => topY(z) - roofThick;
  const emitSlope = (za, zb, hex) => {
    const ta = topY(za), tb = topY(zb);
    const ba = ta - roofThick, bb = tb - roofThick;
    b.pushQuad(BUCKET.MATTE, [x0, tb, zb], [x1, tb, zb], [x1, ta, za], [x0, ta, za], hex);
    b.pushQuad(BUCKET.MATTE, [x0, ba, za], [x1, ba, za], [x1, bb, zb], [x0, bb, zb], soffitHex);
    b.pushQuad(BUCKET.MATTE, [x1, bb, zb], [x1, ba, za], [x1, ta, za], [x1, tb, zb], fasciaHex);
    b.pushQuad(BUCKET.MATTE, [x0, ba, za], [x0, bb, zb], [x0, tb, zb], [x0, ta, za], fasciaHex);
  };
  emitSlope(z0, cz, tileHexA);
  emitSlope(cz, z1, tileHexB);
  b.pushQuad(BUCKET.MATTE, [x0, eaveY - roofThick, z1], [x1, eaveY - roofThick, z1], [x1, eaveY, z1], [x0, eaveY, z1], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x1, eaveY - roofThick, z0], [x0, eaveY - roofThick, z0], [x0, eaveY, z0], [x1, eaveY, z0], fasciaHex);
  addBox(b, x0 + 0.04, x1 - 0.04, ridgeY - 0.08, ridgeY + 0.10, cz - 0.14, cz + 0.14, PAL.giwaRidge, BUCKET.MATTE, { bottom: true });
  if (finialTopY && finialTopY > ridgeY + 0.12) {
    for (const fx of [x0 + 0.26, x1 - 0.26]) {
      addBox(b, fx - 0.16, fx + 0.16, ridgeY - 0.08, finialTopY, cz - 0.175, cz + 0.175, tileHexA, BUCKET.MATTE);
    }
  }
  return { topY, botY };
}

/**
 * Flush solid 3D granite stairs (ZERO open quads, grounded at yBot).
 * Supports dir: '+z', '-z', '+x', '-x'.
 */
function addFlushStairs(b, {
  x0, x1, z0, z1, yBot = 0.0, yTop = 0.65, steps = 4,
  dir = '+z',
  stepHex = PAL.graniteBright,
  altHex = PAL.graniteLight,
  cheekHex = PAL.graniteMid,
  cheeks = true,
} = {}) {
  const rise = yTop - yBot;
  if (dir === '+z' || dir === '-z') {
    const depth = z1 - z0;
    for (let i = 0; i < steps; i++) {
      const f0 = i / steps;
      const f1 = (i + 1) / steps;
      const sy1 = yBot + rise * f1;
      const sz0 = dir === '+z' ? z1 - depth * f1 : z0 + depth * f0;
      const sz1 = dir === '+z' ? z1 - depth * f0 : z0 + depth * f1;
      addBox(b, x0, x1, yBot, sy1, sz0, sz1, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
    }
    if (cheeks) {
      for (const sx of [-1, 1]) {
        const cx0 = sx < 0 ? x0 - 0.42 : x1;
        const cx1 = sx < 0 ? x0 : x1 + 0.42;
        addBox(b, cx0, cx1, yBot, yTop + 0.16, z0, z1 + (dir === '+z' ? 0.06 : 0), cheekHex, BUCKET.MATTE);
      }
    }
    return;
  }
  const depth = x1 - x0;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps;
    const f1 = (i + 1) / steps;
    const sy1 = yBot + rise * f1;
    const sx0 = dir === '-x' ? x0 + depth * f0 : x1 - depth * f1;
    const sx1 = dir === '-x' ? x0 + depth * f1 : x1 - depth * f0;
    addBox(b, sx0, sx1, yBot, sy1, z0, z1, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
  }
  if (cheeks) {
    for (const sz of [-1, 1]) {
      const cz0 = sz < 0 ? z0 - 0.36 : z1;
      const cz1 = sz < 0 ? z0 : z1 + 0.36;
      addBox(b, x0 - (dir === '-x' ? 0.06 : 0), x1 + (dir === '+x' ? 0.06 : 0), yBot, yTop + 0.16, cz0, cz1, cheekHex, BUCKET.MATTE);
    }
  }
}

/**
 * Solid 3D Anchored Hanji-Lattice Doors / Window Wall (ZERO 2-triangle open quads).
 * Backing slab embeds 22 mm into wall; glow panes embed 24 mm into backing (+34 mm proud);
 * mullions and frames project cleanly with >= 25 mm clearance on all parallel faces.
 */
function addSolidHanjiDoors(b, {
  u0, u1, y0, y1, wallCoord,
  face = '+z',
  bays = 3,
  mullionHex = PAL.hanokPine,
  frameHex = PAL.hanokDark,
  backingHex = PAL.plasterShade,
  glowHex = PAL.glowWarm,
  litMask = null,
  mullionProj = 0.17,
  frameProj = 0.12,
  mullionHalfW = 0.075,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const bayW = (u1 - u0) / bays;

  const pushSlab = (ua, ub, va, vb, dBack, dFront, hex, bucket = BUCKET.MATTE, withBottom = true) => {
    const c0 = wallCoord + sign * dBack;
    const c1 = wallCoord + sign * dFront;
    const opts = withBottom ? { bottom: true } : {};
    if (isZ) addBox(b, ua, ub, va, vb, Math.min(c0, c1), Math.max(c0, c1), hex, bucket, opts);
    else addBox(b, Math.min(c0, c1), Math.max(c0, c1), va, vb, ua, ub, hex, bucket, opts);
  };

  pushSlab(u0 + 0.04, u1 - 0.04, y0 + 0.04, y1 - 0.04, -0.024, 0.034, backingHex, BUCKET.MATTE, true);
  pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y0 - 0.07, y0 + 0.07, -0.048, frameProj, frameHex, BUCKET.MATTE, true);
  pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y1 - 0.07, y1 + 0.07, -0.048, frameProj, frameHex, BUCKET.MATTE, true);

  const gBot = y0 + 0.18;
  const gTop = y1 - 0.18;
  for (let i = 0; i < bays; i++) {
    const lit = litMask ? litMask(i, bays) : true;
    if (lit && gTop > gBot + 0.18) {
      const bu0 = u0 + i * bayW + mullionHalfW + 0.06;
      const bu1 = u0 + (i + 1) * bayW - mullionHalfW - 0.06;
      if (bu1 > bu0 + 0.16) {
        pushSlab(bu0, bu1, gBot, gTop, 0.010, 0.068, glowHex, BUCKET.GLOW, false);
      }
    }
  }
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushSlab(mu - mullionHalfW, mu + mullionHalfW, y0, y1, -0.072, mullionProj, mullionHex, BUCKET.MATTE, false);
  }
}

/**
 * Clean Korean square stone garden/temple lantern (banghyeong seokdeung, ~2.5 m).
 */
function addCleanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.88 } = {}) {
  const s = scale;
  addBox(b, x - 0.42 * s, x + 0.42 * s, y, y + 0.24 * s, z - 0.42 * s, z + 0.42 * s, PAL.graniteDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.22 * s, y1: y + 0.52 * s, r0: 0.42 * s, r1: 0.24 * s, sides: 4, hex: PAL.graniteMid });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.50 * s, y1: y + 1.42 * s, r0: 0.18 * s, r1: 0.16 * s, sides: 4, hex: PAL.graniteLight, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.40 * s, y1: y + 1.66 * s, r0: 0.22 * s, r1: 0.44 * s, sides: 4, hex: PAL.graniteBright, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.64 * s, y1: y + 2.18 * s, r0: 0.25 * s, r1: 0.25 * s, sides: 4, hex: PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false });
  const cOff = 0.177 * s;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = x + sx * cOff;
      const mz = z + sz * cOff;
      addPillar(b, mx - 0.042 * s, mx + 0.042 * s, y + 1.64 * s, y + 2.20 * s, mz - 0.042 * s, mz + 0.042 * s, PAL.graniteMid, BUCKET.MATTE);
    }
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.16 * s, y1: y + 2.28 * s, r0: 0.58 * s, r1: 0.60 * s, sides: 4, hex: PAL.graniteDark, capTop: false, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.26 * s, y1: y + 2.58 * s, r0: 0.60 * s, r1: 0.16 * s, sides: 4, hex: PAL.graniteLight, capTop: true, capBot: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.56 * s, y1: y + 2.78 * s, r0: 0.13 * s, r1: 0.0, sides: 4, hex: PAL.graniteBright, capTop: false });
}

/**
 * Clean solid 3D Heritage Memorial Stele (biseok) with embedded plaque relief (fl2 = 0).
 */
function addCleanStele(b, { x = 0, z = 0, y = 0, scale = 1.0, facing = '+z' } = {}) {
  const s = scale;
  const swap = facing === '+x' || facing === '-x';
  const boxS = (lx0, lx1, ly0, ly1, lz0, lz1, hex, opts = {}) => {
    if (!swap) addBox(b, x + lx0 * s, x + lx1 * s, y + ly0 * s, y + ly1 * s, z + lz0 * s, z + lz1 * s, hex, BUCKET.MATTE, opts);
    else addBox(b, x + lz0 * s, x + lz1 * s, y + ly0 * s, y + ly1 * s, z + lx0 * s, z + lx1 * s, hex, BUCKET.MATTE, opts);
  };
  boxS(-0.82, 0.82, 0.0, 0.24, -0.62, 0.62, PAL.graniteMid);
  boxS(-0.60, 0.60, 0.22, 0.62, -0.44, 0.44, PAL.graniteLight);
  boxS(-0.44, 0.44, 0.60, 0.78, -0.26, 0.26, PAL.graniteBright);
  boxS(-0.38, 0.38, 0.76, 2.34, -0.13, 0.13, PAL.shaleDark);
  // Solid 3D inscribed ochre panel embedded 30 mm into tablet and proud by +32 mm
  const fSign = (facing === '-z' || facing === '-x') ? -1 : 1;
  const pz0 = fSign > 0 ? 0.10 : -0.162;
  const pz1 = fSign > 0 ? 0.162 : -0.10;
  boxS(-0.27, 0.27, 1.02, 2.08, pz0, pz1, PAL.petroOchre, { bottom: true });
  boxS(-0.52, 0.52, 2.32, 2.58, -0.24, 0.24, PAL.graniteLight, { bottom: true });
  boxS(-0.36, 0.36, 2.56, 2.80, -0.17, 0.17, PAL.graniteBright);
}

/**
 * Clean solid 3D Heritage Park Bench (granite or cedar timber with embedded backrest posts).
 */
function addCleanBench(b, { x = 0, z = 0, y = 0, axis = 'x', length = 1.9, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const boxB = (lx0, lx1, ly0, ly1, lz0, lz1, hex, opts = {}) => {
    if (axis === 'x') addBox(b, x + lx0, x + lx1, y + ly0, y + ly1, z + lz0, z + lz1, hex, BUCKET.MATTE, opts);
    else addBox(b, x + lz0, x + lz1, y + ly0, y + ly1, z + lx0, z + lx1, hex, BUCKET.MATTE, opts);
  };
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.66;
      boxB(lx - 0.14, lx + 0.14, 0.0, 0.40, -0.22, 0.22, PAL.graniteDark);
    }
    boxB(-hl, hl, 0.38, 0.50, -0.28, 0.28, PAL.graniteBright, { bottom: true });
    return;
  }
  // Timber bench: legs inset 40 mm behind seat front edge; backrest posts pierce backrest planks (>= 28 mm)
  for (const lx of [-hl * 0.76, hl * 0.76]) {
    boxB(lx - 0.055, lx + 0.055, 0.0, 0.46, -0.26, 0.22, PAL.bronzeDark);
    boxB(lx - 0.048, lx + 0.048, 0.42, 0.88, -0.28, -0.20, PAL.bronzeDark);
  }
  boxB(-hl, hl, 0.44, 0.52, -0.22, 0.26, PAL.cedarLight, { bottom: true });
  boxB(-hl, hl, 0.66, 0.84, -0.25, -0.17, PAL.cedarDark, { bottom: true });
}

/**
 * Clean solid 3D Timber Viewing Rail segment along X or Z with skipFirstPost/skipLastPost
 * to guarantee zero duplicate coincident corner posts.
 */
function addTimberRailing(b, {
  x0, z0, x1, z1, y = 0, height = 0.96, postStep = 2.4,
  skipFirstPost = false, skipLastPost = false,
  postHex = PAL.hanokDark, railHex = PAL.cedarDark,
} = {}) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  const isX = Math.abs(dx) >= Math.abs(dz);
  const nSpans = Math.max(1, Math.round(len / postStep));
  for (let i = 0; i <= nSpans; i++) {
    if (i === 0 && skipFirstPost) continue;
    if (i === nSpans && skipLastPost) continue;
    const t = i / nSpans;
    const px = x0 + dx * t;
    const pz = z0 + dz * t;
    addBox(b, px - 0.065, px + 0.065, y, y + height, pz - 0.065, pz + 0.065, postHex, BUCKET.MATTE);
  }
  if (isX) {
    const xa = Math.min(x0, x1) + (skipFirstPost ? 0.065 : 0);
    const xb = Math.max(x0, x1) - (skipLastPost ? 0.065 : 0);
    addBox(b, xa, xb, y + height - 0.14, y + height - 0.03, z0 - 0.042, z0 + 0.042, railHex, BUCKET.MATTE, { bottom: true });
    addBox(b, xa, xb, y + height * 0.48, y + height * 0.56, z0 - 0.036, z0 + 0.036, railHex, BUCKET.MATTE, { bottom: true });
  } else {
    const za = Math.min(z0, z1) + (skipFirstPost ? 0.065 : 0);
    const zb = Math.max(z0, z1) - (skipLastPost ? 0.065 : 0);
    addBox(b, x0 - 0.042, x0 + 0.042, y + height - 0.14, y + height - 0.03, za, zb, railHex, BUCKET.MATTE, { bottom: true });
    addBox(b, x0 - 0.036, x0 + 0.036, y + height * 0.48, y + height * 0.56, za, zb, railHex, BUCKET.MATTE, { bottom: true });
  }
}

/**
 * Sample a dense 9x5 grid across [x0, x1] x [z0, z1] to find the true minimum outer roof height
 * (captures curved paljak mid-eave sag where corners curve upward via eaveLift).
 */
function minRoofTopOverRect(roof, x0, x1, z0, z1) {
  let minY = Infinity;
  for (let ix = 0; ix <= 8; ix++) {
    const wx = x0 + ((x1 - x0) * ix) / 8;
    for (let iz = 0; iz <= 4; iz++) {
      const wz = z0 + ((z1 - z0) * iz) / 4;
      const y = roof.meshTopY(wx, wz);
      if (y < minY) minY = y;
    }
  }
  return minY;
}

/**
 * Clean solid 3D Korean Temple / Courtyard Wall with closed pitched giwa cap (ZERO open 2-tri quads).
 */
function addSolidHanokWall(b, {
  x0, x1, z0, z1, y = 0, height = 1.85, axis = 'x',
  plinthHex = PAL.graniteMid, wallHex = PAL.plasterWarm, capHex = PAL.giwaDark,
} = {}) {
  const yPlinth = y + height * 0.28;
  const yBody = y + height * 0.80;
  const yPeak = y + height;
  if (axis === 'x') {
    const cz = (z0 + z1) * 0.5;
    const ht = (z1 - z0) * 0.5;
    const capY0 = yBody - 0.04;
    const cx0 = x0 - 0.04, cx1 = x1 + 0.04;
    const cz0 = cz - ht - 0.16, cz1 = cz + ht + 0.16;
    addBox(b, x0, x1, y, yPlinth, cz - ht - 0.05, cz + ht + 0.05, plinthHex, BUCKET.MATTE);
    addBox(b, x0 + 0.04, x1 - 0.04, yPlinth - 0.02, yBody, cz - ht, cz + ht, wallHex, BUCKET.MATTE);
    addTaperedBox(b, cx0, cx1, cz0, cz1, cx0, cx1, cz - 0.06, cz + 0.06, capY0, yPeak, capHex, true, BUCKET.MATTE);
    // Solid bottom soffit face (-Y outward) pierced by plaster wall top (40 mm embed -> 0.00 mm gap)
    b.pushQuad(BUCKET.MATTE, [cx0, capY0, cz0], [cx1, capY0, cz0], [cx1, capY0, cz1], [cx0, capY0, cz1], PAL.hanokDark);
  } else {
    const cx = (x0 + x1) * 0.5;
    const ht = (x1 - x0) * 0.5;
    const capY0 = yBody - 0.04;
    const cx0 = cx - ht - 0.16, cx1 = cx + ht + 0.16;
    const cz0 = z0 - 0.04, cz1 = z1 + 0.04;
    addBox(b, cx - ht - 0.05, cx + ht + 0.05, y, yPlinth, z0, z1, plinthHex, BUCKET.MATTE);
    addBox(b, cx - ht, cx + ht, yPlinth - 0.02, yBody, z0 + 0.04, z1 - 0.04, wallHex, BUCKET.MATTE);
    addTaperedBox(b, cx0, cx1, cz0, cz1, cx - 0.06, cx + 0.06, cz0, cz1, capY0, yPeak, capHex, true, BUCKET.MATTE);
    // Solid bottom soffit face (-Y outward) pierced by plaster wall top (40 mm embed -> 0.00 mm gap)
    b.pushQuad(BUCKET.MATTE, [cx0, capY0, cz0], [cx1, capY0, cz0], [cx1, capY0, cz1], [cx0, capY0, cz1], PAL.hanokDark);
  }
}

/**
 * Clean solid 3D Red Spiked Ceremonial Spirit Gate (Hongsalmun) with >= 30 mm emblem clearance.
 */
function addCleanHongsalmun(b, { cx = 0, cz = 0, y = 0, width = 4.4, height = 4.8, spikes = 7 } = {}) {
  const hw = width * 0.5;
  for (const sx of [-1, 1]) {
    const px = cx + sx * hw;
    addBox(b, px - 0.30, px + 0.30, y, y + 0.58, cz - 0.30, cz + 0.30, PAL.graniteBright, BUCKET.MATTE);
    addBox(b, px - 0.16, px + 0.16, y + 0.56, y + height, cz - 0.16, cz + 0.16, PAL.crimson, BUCKET.MATTE);
    addStrut(b, [px, y + 0.36, cz + 0.52], [px, y + 1.65, cz], 0.065, PAL.crimsonDark, BUCKET.MATTE);
    addStrut(b, [px, y + 0.36, cz - 0.52], [px, y + 1.65, cz], 0.065, PAL.crimsonDark, BUCKET.MATTE);
    addBox(b, px - 0.16, px + 0.16, y, y + 0.42, cz + 0.40, cz + 0.64, PAL.graniteMid, BUCKET.MATTE);
    addBox(b, px - 0.16, px + 0.16, y, y + 0.42, cz - 0.64, cz - 0.40, PAL.graniteMid, BUCKET.MATTE);
  }
  const barY1 = y + height * 0.78;
  const barY2 = y + height * 0.90;
  addBox(b, cx - hw - 0.52, cx + hw + 0.52, barY1 - 0.11, barY1 + 0.11, cz - 0.12, cz + 0.12, PAL.crimson, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - hw - 0.44, cx + hw + 0.44, barY2 - 0.10, barY2 + 0.10, cz - 0.11, cz + 0.11, PAL.crimson, BUCKET.MATTE, { bottom: true });
  for (let i = 0; i < spikes; i++) {
    const t = -0.82 + (i / (spikes - 1)) * 1.64;
    const lx = cx + t * hw;
    addBox(b, lx - 0.055, lx + 0.055, barY1 - 0.10, y + height + 0.62, cz - 0.055, cz + 0.055, PAL.crimsonDark, BUCKET.MATTE);
  }
  // Central sam-taeguk emblem with >= 32 mm Z separation between gold backing and blue/red faces
  const tY = y + height + 0.22;
  addBox(b, cx - 0.30, cx + 0.30, tY - 0.30, tY + 0.30, cz - 0.09, cz + 0.09, PAL.ochre, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.19, cx - 0.015, tY - 0.19, tY + 0.19, cz - 0.124, cz + 0.124, '#30578a', BUCKET.MATTE, { bottom: true });
  addBox(b, cx + 0.015, cx + 0.19, tY - 0.19, tY + 0.19, cz - 0.124, cz + 0.124, '#b6342a', BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded sculpted Korean red pine (sonamu): trunk + 2 angled boughs deeply penetrating
 * every sub=0 canopy blob center (0.00 mm gap, compact ~85 tris per tree).
 */
function addCleanPine(b, {
  x = 0, z = 0, y = 0, scale = 1.0,
  leanX = 0.42, leanZ = 0.22, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const p0 = [x, y - 0.14, z];
  const pCrown = [x + leanX * 1.02 * s, y + 4.35 * s, z + leanZ * 0.96 * s];
  addStrut(b, p0, pCrown, 0.145 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
  const pLower = [x + leanX * 0.40 * s, y + 1.85 * s, z + leanZ * 0.38 * s];
  addStrut(b, p0, pLower, 0.24 * s, PALETTE.pineBarkBase, BUCKET.MATTE);

  addBlob(b, {
    x: pCrown[0], y: pCrown[1] + 0.10 * s, z: pCrown[2],
    rx: 1.82 * s, ry: 0.92 * s, rz: 1.70 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.07, sub: 0, flattenBottom: 0.78, seed: seed + 13,
  });

  const a0 = rng() * 0.9;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pB1 = [x + leanX * 0.48 * s, y + 2.10 * s, z + leanZ * 0.46 * s];
  const pB2 = [x + leanX * 0.76 * s, y + 3.25 * s, z + leanZ * 0.72 * s];
  const branches = [
    { from: pB1, dx: 1.24, dy: 1.18, dz: 0.52, rx: 1.40, ry: 0.76, rz: 1.30 },
    { from: pB2, dx: -1.14, dy: 0.48, dz: -0.48, rx: 1.32, ry: 0.72, rz: 1.24 },
  ];
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addStrut(b, br.from, tip, 0.095 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.08 * s, z: tip[2],
      rx: br.rx * s, ry: br.ry * s, rz: br.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.07, sub: 0, flattenBottom: 0.78, seed: seed + 39 + i * 29,
    });
  }
}

/**
 * Grounded broadleaf tree (zelkova, autumn maple, or riverside willow-green crown)
 * with trunk + 2 limbs deeply penetrating sub=0 blobs (0.00 mm gap, zero floating fronds).
 */
function addCleanBroadleafTree(b, {
  x = 0, z = 0, y = 0, scale = 1.0, seed = 1,
  tint = 'zelkova',
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const barkHex = tint === 'maple' ? '#4d3c33' : '#5b4d3f';
  const shadeHex = tint === 'maple' ? PAL.mapleShade : tint === 'willow' ? PALETTE.willowShade : PALETTE.zelkovaShade;
  const midHex = tint === 'maple' ? PAL.mapleMid : tint === 'willow' ? PALETTE.willowMid : PALETTE.zelkovaMid;
  const sunHex = tint === 'maple' ? PAL.mapleSun : tint === 'willow' ? PALETTE.willowSun : PALETTE.zelkovaSun;

  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.14, y1: y + 4.25 * s, r0: 0.25 * s, r1: 0.12 * s, sides: 5, hex: barkHex });
  addBlob(b, {
    x, y: y + 4.35 * s, z,
    rx: 2.02 * s, ry: 1.18 * s, rz: 1.94 * s,
    shadeHex, midHex, sunHex,
    jit: 0.12, sub: 0, flattenBottom: 0.68, seed: seed + 17,
  });

  const a0 = rng() * 1.1;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pMid = [x, y + 2.05 * s, z];
  const limbs = [
    { dx: 1.18, dy: 1.32, dz: 0.50, rx: 1.44, ry: 0.90, rz: 1.38 },
    { dx: -1.12, dy: 1.40, dz: -0.46, rx: 1.40, ry: 0.86, rz: 1.34 },
  ];
  for (let i = 0; i < limbs.length; i++) {
    const lb = limbs[i];
    const rx = (lb.dx * ca - lb.dz * sa) * s;
    const rz = (lb.dx * sa + lb.dz * ca) * s;
    const tip = [pMid[0] + rx, pMid[1] + lb.dy * s, pMid[2] + rz];
    addStrut(b, pMid, tip, 0.10 * s, barkHex, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.08 * s, z: tip[2],
      rx: lb.rx * s, ry: lb.ry * s, rz: lb.rz * s,
      shadeHex, midHex, sunHex,
      jit: 0.12, sub: 0, flattenBottom: 0.68, seed: seed + 43 + i * 31,
    });
  }
}

/**
 * Sculpted multi-faceted granite dolmen capstone (deopgaedol) with outward CCW winding.
 */
function addDolmenCapstone(b, {
  cx = 0, cz = 0, baseY = 2.1,
  rx = 3.8, rz = 2.9, thick = 1.65,
  tiltX = 0.06, tiltZ = -0.04, ry = 0.08,
  topHex = PAL.graniteLight, midHex = PAL.graniteMid, underHex = PAL.graniteDark, lichenHex = PAL.lichenStone,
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
  const contour = [
    [1.00, 0.02],
    [0.78, 0.72],
    [0.14, 0.98],
    [-0.56, 0.86],
    [-1.02, 0.28],
    [-0.92, -0.44],
    [-0.36, -0.94],
    [0.44, -0.88],
  ];
  const n = contour.length;
  const ringPts = (scaleXY, yOff, domeY = 0) => contour.map(([ux, uz], idx) => {
    const ridgeVar = ((idx * 29) % 5 - 2) * 0.024;
    return xf(ux * rx * scaleXY, yOff + domeY * (1 - 0.14 * Math.abs(ux)) + ridgeVar, uz * rz * scaleXY);
  });

  const rBot = ringPts(0.84, 0.0, 0);
  const rMidLow = ringPts(1.00, thick * 0.36, 0);
  const rMidHigh = ringPts(0.93, thick * 0.78, 0.04);
  const rTop = ringPts(0.60, thick * 1.00, 0.10);
  const botCenter = xf(0, 0.06, 0);
  const topCenter = xf(-0.06 * rx, thick * 1.12, 0.04 * rz);

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const bandColA = i % 3 === 0 ? lichenHex : (i % 2 === 0 ? midHex : '#928c80');
    const bandColB = i % 2 === 0 ? topHex : '#a8a296';
    b.pushQuad(BUCKET.MATTE, rBot[j], rBot[i], rMidLow[i], rMidLow[j], underHex);
    b.pushQuad(BUCKET.MATTE, rMidLow[j], rMidLow[i], rMidHigh[i], rMidHigh[j], bandColA);
    b.pushQuad(BUCKET.MATTE, rMidHigh[j], rMidHigh[i], rTop[i], rTop[j], bandColB);
    b.pushTri(BUCKET.MATTE, topCenter, rTop[j], rTop[i], i % 4 === 0 ? lichenHex : topHex);
    b.pushTri(BUCKET.MATTE, botCenter, rBot[i], rBot[j], PAL.graniteDeep);
  }
}

/**
 * Sculpted upright megalith support slab (goyimdol) supporting a dolmen capstone.
 */
function addDolmenSupport(b, {
  cx = 0, cz = 0, y0 = -0.10, y1 = 2.35,
  halfX = 1.9, halfZ = 0.34, ry = 0,
  hex = PAL.graniteMid, darkHex = PAL.graniteDark,
} = {}) {
  const cosR = Math.cos(ry);
  const sinR = Math.sin(ry);
  const xf = (lx, y, lz) => [cx + lx * cosR + lz * sinR, y, cz - lx * sinR + lz * cosR];
  const ym = y0 + (y1 - y0) * 0.55;
  const rings = [
    [xf(-halfX * 1.06, y0, halfZ * 1.12), xf(halfX * 1.06, y0, halfZ * 1.12), xf(halfX * 1.06, y0, -halfZ * 1.12), xf(-halfX * 1.06, y0, -halfZ * 1.12)],
    [xf(-halfX, ym, halfZ), xf(halfX, ym, halfZ), xf(halfX, ym, -halfZ), xf(-halfX, ym, -halfZ)],
    [xf(-halfX * 0.90, y1, halfZ * 0.86), xf(halfX * 0.90, y1, halfZ * 0.86), xf(halfX * 0.90, y1, -halfZ * 0.86), xf(-halfX * 0.90, y1, -halfZ * 0.86)],
  ];
  for (let r = 0; r < 2; r++) {
    const col = r === 0 ? darkHex : hex;
    const a = rings[r], e = rings[r + 1];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      b.pushQuad(BUCKET.MATTE, a[i], a[j], e[j], e[i], col);
    }
  }
  const top = rings[2];
  b.pushQuad(BUCKET.MATTE, top[0], top[1], top[2], top[3], PAL.graniteLight);
}

/**
 * Watertight Bronze Age conical thatched pit-dwelling (umjip) with warm hearth doorway glow.
 */
function addBronzeAgeHut(b, { cx = 0, cz = 0, y = 0, r = 2.45, h = 3.95, entryDir = '-x' } = {}) {
  // Circular earthen bank plinth
  addPolyFrustum(b, { cx, cz, y0: y - 0.08, y1: y + 0.42, r0: r * 1.04, r1: r * 0.96, sides: 10, hex: PAL.soilDark, altHex: '#5e5141' });
  // Conical reed-thatch roof (outer slope + recessed interior + apex cap)
  addPolyFrustum(b, { cx, cz, y0: y + 0.36, y1: y + h * 0.62, r0: r * 1.08, r1: r * 0.56, sides: 10, hex: PAL.thatchMid, altHex: PAL.thatchDark, capBot: true });
  addPolyFrustum(b, { cx, cz, y0: y + h * 0.60, y1: y + h - 0.16, r0: r * 0.57, r1: 0.18, sides: 10, hex: PAL.thatchLight, altHex: PAL.thatchMid, capTop: true });
  addPolyFrustum(b, { cx, cz, y0: y + h - 0.22, y1: y + h, r0: 0.22, r1: 0.0, sides: 6, hex: PAL.thatchDark, capTop: false });

  // Solid 3D timber-framed doorway vestibule + warm glowing hearth interior
  const sx = entryDir === '+x' ? 1 : -1;
  const ex0 = cx + (sx < 0 ? -r - 0.32 : r * 0.52);
  const ex1 = cx + (sx < 0 ? -r * 0.52 : r + 0.32);
  addBox(b, ex0, ex1, y, y + 1.52, cz - 0.72, cz + 0.72, PAL.hanokDark, BUCKET.MATTE);
  addTaperedBox(b, ex0 - 0.12, ex1 + 0.12, cz - 0.86, cz + 0.86, ex0 - 0.04, ex1 + 0.04, cz - 0.16, cz + 0.16, y + 1.48, y + 2.02, PAL.thatchMid, true, BUCKET.MATTE);
  // Warm glowing hearth pane embedded cleanly in doorway front face
  const gx0 = sx < 0 ? ex0 - 0.04 : ex1 - 0.04;
  const gx1 = sx < 0 ? ex0 + 0.04 : ex1 + 0.04;
  addBox(b, gx0, gx1, y + 0.16, y + 1.32, cz - 0.44, cz + 0.44, PAL.glowWarm, BUCKET.GLOW, { bottom: false });
}

// ============================================================================
// 3. Six Bespoke UNESCO Heritage Site Builders (Batch G3)
// ============================================================================

/**
 * 1) buyeo-busosanseong-nakhwaam:
 *    Buyeo Busosanseong Baekhwajeong & Nakhwaam Cliff Park
 *    Deep -9.20 m cliff skirt, stepped granite Nakhwaam crag, hexagonal Baekhwajeong
 *    pavilion with closed curved giwa roof, Busosanseong rampart walls, cliff pines & maples.
 */
async function buildBusosanseongNakhwaam() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.05 },
    emissive: [0.96, 0.80, 0.46],
    seed: 7301,
  });

  // 1) Deep Mountain Cliff Plinth Skirt (38.4 x 34.4 m, minY = -9.20 m!)
  addTerrainPlinthSkirt(b, {
    x0: -18.5, x1: 18.5, z0: -16.5, z1: 16.5,
    topY: 0.0, skirtDepth: 9.20,
    topHex: PAL.turfMid, sideHex: '#59554e', copingHex: PAL.graniteDark,
    batter: 0.70, courses: 4, topSurface: true,
  });

  // 2) Solid 3D Flagstone Summit Promenade & Overlook Plaza (disjoint slabs flush at y = 0.0)
  addBox(b, -3.4, 3.4, 0.0, 0.04, -3.6, 15.8, PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -15.4, -3.42, 0.0, 0.04, 1.8, 5.2, PAL.gravelLight, BUCKET.MATTE);
  addBox(b, 3.42, 15.4, 0.0, 0.04, 1.8, 5.2, PAL.gravelLight, BUCKET.MATTE);
  addBox(b, -14.8, -6.2, 0.0, 0.04, -8.2, -5.0, PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 6.2, 14.8, 0.0, 0.04, -8.2, -5.0, PAL.graniteLight, BUCKET.MATTE);

  // 3) Stepped Granite Nakhwaam Cliff Bedrock Outcrop along North Edge (z: -16.4..-4.4)
  addTaperedBox(b, -6.4, 6.4, -15.6, -4.4, -5.2, 5.2, -13.6, -5.0, 0.0, 1.35, '#68645d', true, BUCKET.MATTE);
  addTaperedBox(b, -5.0, 5.0, -13.2, -5.2, -4.4, 4.4, -12.4, -5.6, 1.35, 2.10, '#78736b', true, BUCKET.MATTE);
  addTaperedBox(b, -16.8, -6.0, -15.8, -9.2, -15.4, -6.8, -14.6, -10.0, 0.0, 1.85, '#5e5a53', true, BUCKET.MATTE);
  addTaperedBox(b, -13.2, -7.8, -14.8, -10.6, -12.4, -8.4, -14.0, -11.2, 1.85, 2.85, '#726d65', true, BUCKET.MATTE);
  addTaperedBox(b, 6.0, 16.8, -15.8, -9.2, 6.8, 15.4, -14.6, -10.0, 0.0, 1.65, '#605c55', true, BUCKET.MATTE);
  addTaperedBox(b, 8.2, 13.8, -14.6, -10.8, 8.8, 13.0, -13.8, -11.4, 1.65, 2.55, '#767169', true, BUCKET.MATTE);

  // Carved Nakhwaam cliff inscription tablet embedded 40 mm into east crag south face
  addBox(b, 9.6, 12.2, 0.45, 2.05, -10.85, -10.62, PAL.shaleDark, BUCKET.MATTE, { bottom: true });
  addBox(b, 9.85, 11.95, 0.65, 1.85, -10.66, -10.58, PAL.petroOchre, BUCKET.MATTE, { bottom: true });

  // Flush granite stairs ascending from summit walkway (y = 0.0) up to cliff terrace (y = 2.10)
  addFlushStairs(b, {
    x0: -2.0, x1: 2.0, z0: -5.4, z1: -2.4, yBot: 0.0, yTop: 2.10, steps: 5,
    dir: '+z', stepHex: PAL.graniteBright, altHex: PAL.graniteLight, cheekHex: PAL.graniteMid,
  });

  // 4) Iconic Hexagonal Baekhwajeong Pavilion perched atop Nakhwaam Crest (cx = 0, cz = -8.6)
  const pavCx = 0.0, pavCz = -8.6, pavBaseY = 2.10, podH = 0.62;
  const yDeck = pavBaseY + podH;
  const pavR = 3.55;
  const nSides = 6;
  const angleOff = Math.PI / nSides;
  const hexPt = (i, r, py) => {
    const a = angleOff + (i / nSides) * Math.PI * 2;
    return [pavCx + Math.cos(a) * r, py, pavCz + Math.sin(a) * r];
  };

  addPolyFrustum(b, { cx: pavCx, cz: pavCz, y0: pavBaseY - 0.06, y1: yDeck - 0.12, r0: pavR * 1.03, r1: pavR, sides: nSides, hex: PAL.graniteMid, altHex: PAL.graniteDark, angleOff });
  addPolyFrustum(b, { cx: pavCx, cz: pavCz, y0: yDeck - 0.14, y1: yDeck, r0: pavR * 1.04, r1: pavR * 1.04, sides: nSides, hex: PAL.graniteBright, angleOff });
  addPolyFrustum(b, { cx: pavCx, cz: pavCz, y0: yDeck - 0.02, y1: yDeck + 0.10, r0: pavR * 0.92, r1: pavR * 0.92, sides: nSides, hex: PAL.maruLight, angleOff });
  addFlushStairs(b, {
    x0: -1.1, x1: 1.1, z0: pavCz + 2.85, z1: pavCz + 3.72, yBot: pavBaseY, yTop: yDeck, steps: 3,
    dir: '+z', stepHex: PAL.graniteBright, altHex: PAL.graniteLight, cheekHex: PAL.graniteMid, cheeks: false,
  });

  const hexRoof = addClosedHexRoof(b, {
    cx: pavCx, cz: pavCz,
    eaveR: pavR * 1.34, eaveY: 6.08, apexY: 8.62, finialTopY: 9.40,
    sides: nSides, rings: 2, eaveLift: 0.34, roofThick: 0.34, angleOff,
  });

  const colR = pavR * 0.84;
  let minColTop = Infinity;
  for (let i = 0; i < nSides; i++) {
    const cp = hexPt(i, colR, yDeck);
    let maxSoff = -Infinity;
    let minTop = Infinity;
    for (const [ox, oz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
      maxSoff = Math.max(maxSoff, hexRoof.meshBotY(cp[0] + ox, cp[2] + oz));
      minTop = Math.min(minTop, hexRoof.meshTopY(cp[0] + ox, cp[2] + oz));
    }
    const colTop = (maxSoff + minTop) * 0.5;
    minColTop = Math.min(minColTop, colTop);
    addPolyFrustum(b, { cx: cp[0], cz: cp[2], y0: yDeck + 0.06, y1: yDeck + 0.28, r0: 0.21, r1: 0.17, sides: 6, hex: PAL.graniteLight, capTop: false });
    addPolyFrustum(b, { cx: cp[0], cz: cp[2], y0: yDeck + 0.24, y1: colTop, r0: 0.135, r1: 0.125, sides: 6, hex: PAL.crimson, capTop: false });
    if (i !== 1) {
      const j = (i + 1) % nSides;
      const pA = hexPt(i, colR, yDeck + 0.10);
      const pB = hexPt(j, colR, yDeck + 0.10);
      addStrut(b, [pA[0], yDeck + 0.78, pA[2]], [pB[0], yDeck + 0.78, pB[2]], 0.055, PAL.hanokPine, BUCKET.MATTE);
      addStrut(b, [pA[0], yDeck + 0.40, pA[2]], [pB[0], yDeck + 0.40, pB[2]], 0.045, PAL.hanokDark, BUCKET.MATTE);
      for (const t of [0.25, 0.50, 0.75]) {
        const bx = pA[0] + (pB[0] - pA[0]) * t;
        const bz = pA[2] + (pB[2] - pA[2]) * t;
        addStrut(b, [bx, yDeck + 0.08, bz], [bx, yDeck + 0.78, bz], 0.032, PAL.hanokPine, BUCKET.MATTE);
      }
    }
  }
  const fTop = minColTop - 0.06;
  addPolyFrustum(b, { cx: pavCx, cz: pavCz, y0: fTop - 0.48, y1: fTop - 0.30, r0: colR * 1.03, r1: colR * 1.03, sides: nSides, hex: PAL.crimson, capTop: false, capBot: true, angleOff });
  addPolyFrustum(b, { cx: pavCx, cz: pavCz, y0: fTop - 0.30, y1: fTop - 0.14, r0: colR * 1.08, r1: colR * 1.08, sides: nSides, hex: PAL.celadon, capTop: false, capBot: true, angleOff });
  addPolyFrustum(b, { cx: pavCx, cz: pavCz, y0: fTop - 0.14, y1: fTop, r0: colR * 1.12, r1: colR * 1.12, sides: nSides, hex: PAL.ochre, capTop: false, capBot: true, angleOff });

  // Solid 3D Hanging Lantern suspended directly from closed hexagonal roof soffit (0.00 mm gap!)
  const apexSoffit = hexRoof.meshBotY(pavCx, pavCz);
  addPolyFrustum(b, { cx: pavCx, cz: pavCz, y0: 5.58, y1: apexSoffit + 0.12, r0: 0.045, r1: 0.045, sides: 6, hex: PAL.hanokDark, capTop: false });
  addPolyFrustum(b, { cx: pavCx, cz: pavCz, y0: 5.52, y1: 5.66, r0: 0.34, r1: 0.18, sides: 6, hex: PAL.hanokDark, capBot: true });
  addPolyFrustum(b, { cx: pavCx, cz: pavCz, y0: 4.92, y1: 5.54, r0: 0.28, r1: 0.28, sides: 6, hex: PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false, capBot: false });
  addPolyFrustum(b, { cx: pavCx, cz: pavCz, y0: 4.82, y1: 4.94, r0: 0.32, r1: 0.32, sides: 6, hex: PAL.hanokDark, capBot: true });

  // 5) Busosanseong Fortress Rampart Walls flanking the summit approach
  for (const sx of [-1, 1]) {
    const wx0 = sx < 0 ? -17.8 : 7.4;
    const wx1 = sx < 0 ? -7.4 : 17.8;
    addTaperedBox(b, wx0, wx1, -4.4, -1.8, wx0, wx1, -4.0, -2.2, 0.0, 2.25, PAL.graniteMid, true, BUCKET.MATTE);
    addBox(b, wx0 - 0.05, wx1 + 0.05, 2.20, 2.40, -4.12, -2.08, PAL.graniteBright, BUCKET.MATTE, { bottom: true });
    for (let m = 0; m < 4; m++) {
      const mx0 = wx0 + 0.35 + m * 2.52;
      const mx1 = mx0 + 2.08;
      addBox(b, mx0, mx1, 2.38, 3.04, -4.06, -3.68, PAL.plasterShade, BUCKET.MATTE);
      addBox(b, mx0 - 0.05, mx1 + 0.05, 3.02, 3.16, -4.12, -3.62, PAL.giwaDark, BUCKET.MATTE, { bottom: true });
    }
  }

  addTimberRailing(b, { x0: -15.0, z0: -8.5, x1: -6.2, z1: -8.5, y: 0.0, postStep: 2.2 });
  addTimberRailing(b, { x0: -15.0, z0: -8.5, x1: -15.0, z1: -5.0, y: 0.0, postStep: 1.75, skipFirstPost: true });
  addTimberRailing(b, { x0: 6.2, z0: -8.5, x1: 15.0, z1: -8.5, y: 0.0, postStep: 2.2 });
  addTimberRailing(b, { x0: 15.0, z0: -8.5, x1: 15.0, z1: -5.0, y: 0.0, postStep: 1.75, skipFirstPost: true });

  // 6) Stele, Stone Lanterns, Benches, Cliffside Pines & Autumn Maples
  addCleanStele(b, { x: -11.6, z: 6.6, y: 0.0, scale: 0.95, facing: '+z' });
  addCleanStoneLantern(b, { x: -4.4, z: 8.6, y: 0.0, scale: 0.90 });
  addCleanStoneLantern(b, { x: 4.4, z: 8.6, y: 0.0, scale: 0.90 });
  addCleanBench(b, { x: -7.2, z: 1.0, y: 0.0, axis: 'x', style: 'granite' });
  addCleanBench(b, { x: 7.2, z: 1.0, y: 0.0, axis: 'x', style: 'granite' });

  addCleanPine(b, { x: -13.4, z: -11.8, y: 1.80, scale: 0.92, leanX: 0.55, leanZ: -0.35, seed: 101 });
  addCleanPine(b, { x: 13.6, z: -11.6, y: 1.60, scale: 0.95, leanX: -0.52, leanZ: -0.30, seed: 102 });
  addCleanPine(b, { x: -13.6, z: 11.4, y: 0.0, scale: 1.05, leanX: 0.40, leanZ: 0.25, seed: 103 });
  addCleanBroadleafTree(b, { x: -8.4, z: 11.8, y: 0.0, scale: 0.90, seed: 119, tint: 'maple' });
  addCleanBroadleafTree(b, { x: 11.8, z: 11.4, y: 0.0, scale: 0.96, seed: 106, tint: 'maple' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/buyeo-busosanseong-nakhwaam.glb');
  const stat = await exportHeritageGlb(b, { prefix: 'buyeo_busosanseong_nakhwaam', outPath });
  stat.bytes = await packLeanGlb(outPath);
  return stat;
}

/**
 * 2) buyeo-neungsanri-tombs:
 *    Buyeo Royal Tombs in Neungsan-ri Park
 *    6 aligned Sabi Baekje royal tumuli (2 rows of 3) with cut-granite curb rings,
 *    axial chamdo avenue, Hongsalmun red ceremonial gate, Jaesil ritual pavilion, pines.
 */
async function buildNeungsanriTombs() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    emissive: [0.96, 0.80, 0.46],
    seed: 7302,
  });

  // 1) Broad Grassy Royal Cemetery Terrace Plinth (42.2 x 37.2 m, minY = -6.40 m)
  addTerrainPlinthSkirt(b, {
    x0: -20.5, x1: 20.5, z0: -18.0, z1: 18.0,
    topY: 0.0, skirtDepth: 6.40,
    topHex: PAL.turfMid, sideHex: PAL.graniteDark, copingHex: PAL.graniteMid,
    batter: 0.60, courses: 3, topSurface: true,
  });

  // 2) Raised Upper Royal Tomb Terrace (rear row, z: -17.6..-5.8, y: 0.0..0.84)
  addBox(b, -19.8, 19.8, 0.0, 0.84, -17.6, -5.8, PAL.turfBright, BUCKET.MATTE);
  // Dressed granite retaining face along south edge of upper terrace (40 mm proud at ends, split around stairs)
  addBox(b, -19.84, -2.4, 0.0, 0.92, -6.15, -5.65, PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 2.4, 19.84, 0.0, 0.92, -6.15, -5.65, PAL.graniteMid, BUCKET.MATTE);
  addFlushStairs(b, {
    x0: -2.0, x1: 2.0, z0: -5.8, z1: -4.2, yBot: 0.0, yTop: 0.84, steps: 4,
    dir: '+z', stepHex: PAL.graniteBright, altHex: PAL.graniteLight, cheekHex: PAL.graniteDark,
  });

  // 3) 6 Aligned Sabi Baekje Royal Tumuli (2 neat rows of 3 with granite retaining rings)
  const rearTombs = [
    { x: -12.4, z: -11.8, rx: 4.5, rz: 4.3, h: 4.35, seed: 201 },
    { x: 0.0, z: -12.0, rx: 4.9, rz: 4.6, h: 4.85, seed: 202 },
    { x: 12.4, z: -11.8, rx: 4.5, rz: 4.3, h: 4.40, seed: 203 },
  ];
  for (const t of rearTombs) {
    addTumulusMound(b, {
      x: t.x, z: t.z, y: 0.84, rx: t.rx, rz: t.rz, h: t.h,
      segs: 12, rings: 3, baseCurb: true, curbH: 0.42, curbHex: PAL.graniteLight,
      grassHex: PAL.turfMid, sunHex: PAL.turfBright, shadeHex: PAL.turfShade, sink: 0.16, seed: t.seed,
    });
  }
  const frontTombs = [
    { x: -12.2, z: -0.4, rx: 4.3, rz: 4.1, h: 3.95, seed: 204 },
    { x: 0.0, z: -0.4, rx: 4.5, rz: 4.2, h: 4.30, seed: 205 },
    { x: 12.2, z: -0.4, rx: 4.3, rz: 4.1, h: 4.05, seed: 206 },
  ];
  for (const t of frontTombs) {
    addTumulusMound(b, {
      x: t.x, z: t.z, y: 0.0, rx: t.rx, rz: t.rz, h: t.h,
      segs: 12, rings: 3, baseCurb: true, curbH: 0.42, curbHex: PAL.graniteLight,
      grassHex: PAL.turfMid, sunHex: PAL.turfBright, shadeHex: PAL.turfShade, sink: 0.16, seed: t.seed,
    });
  }

  // 4) Formal Axial Ceremonial Avenue (chamdo) & Disjoint Cross-Aisle (solid 3D slabs flush at y = 0.0)
  addBox(b, -2.2, 2.2, 0.0, 0.04, 4.4, 17.4, PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -17.6, -2.22, 0.0, 0.04, 5.2, 7.6, PAL.gravelLight, BUCKET.MATTE);
  addBox(b, 2.22, 17.6, 0.0, 0.04, 5.2, 7.6, PAL.gravelLight, BUCKET.MATTE);

  // 5) Red Ceremonial Hongsalmun Gate straddling the South Avenue (z = +14.6)
  addCleanHongsalmun(b, { cx: 0.0, cz: 14.6, y: 0.0, width: 4.6, height: 4.8, spikes: 7 });

  // 6) Jaesil Ritual Pavilion on SE lawn (x: +8.2..+16.6, z: +8.8..+14.2)
  const jCx = 12.4, jCz = 11.5;
  addBox(b, 8.2, 16.6, 0.0, 0.62, 8.8, 14.2, PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 8.35, 16.45, 0.62, 0.76, 8.95, 10.25, PAL.maruLight, BUCKET.MATTE);
  addFlushStairs(b, {
    x0: 11.1, x1: 13.7, z0: 7.6, z1: 8.8, yBot: 0.0, yTop: 0.62, steps: 3,
    dir: '-z', stepHex: PAL.graniteBright, altHex: PAL.graniteLight, cheekHex: PAL.graniteDark,
  });

  const jRoof = addClosedPaljakRoof(b, {
    cx: jCx, cz: jCz,
    eaveX: 5.4, eaveZ: 3.8, ridgeX: 3.1,
    eaveH: 3.55, ridgeH: 6.10, topH: 6.45,
    eaveLift: 0.28, ridgeLift: 0.14, roofThick: 0.34,
    xSegs: 2, zSegs: 2, gableSplit: 0.46,
  });

  const jWallTop = minRoofTopOverRect(jRoof, 8.8, 16.0, 10.2, 13.7) - 0.12;
  addBox(b, 8.8, 16.0, 0.62, jWallTop, 10.2, 13.7, PAL.plasterWarm, BUCKET.MATTE);

  // 4 Front Veranda Columns on -Z face clamped into jRoof.meshBotY / meshTopY
  const jColXs = [8.9, 11.2, 13.6, 15.9];
  let jMinColTop = Infinity;
  for (const px of jColXs) {
    let maxSoff = -Infinity, minTop = Infinity;
    for (const [ox, oz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) {
      maxSoff = Math.max(maxSoff, jRoof.meshBotY(px + ox, 9.20 + oz));
      minTop = Math.min(minTop, jRoof.meshTopY(px + ox, 9.20 + oz));
    }
    const cTop = (maxSoff + minTop) * 0.5;
    jMinColTop = Math.min(jMinColTop, cTop);
    addBox(b, px - 0.20, px + 0.20, 0.62, 0.84, 9.00, 9.40, PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, px - 0.13, px + 0.13, 0.82, cTop, 9.07, 9.33, PAL.crimson, BUCKET.MATTE);
  }
  const jBeamTop = Math.min(jMinColTop - 0.04, jRoof.meshTopY(jCx, 9.10) - 0.10);
  // Inset tie beam 35 mm inside column faces (9.105..9.295 vs 9.07..9.33)
  addBox(b, 8.9, 15.9, jBeamTop - 0.30, jBeamTop, 9.105, 9.295, PAL.hanokDark, BUCKET.MATTE, { bottom: true });

  // Warm Glowing Hanji Doors facing the tomb avenue (-Z)
  addSolidHanjiDoors(b, {
    u0: 9.4, u1: 15.4, y0: 0.90, y1: 2.95, wallCoord: 10.20,
    face: '-z', bays: 3, glowHex: PAL.glowWarm,
  });

  // 7) Baekje Stone Lanterns, Heritage Stele, Benches & Perimeter Pines (up to 8.8 m!)
  addCleanStoneLantern(b, { x: -3.8, z: 9.8, y: 0.0, scale: 0.92 });
  addCleanStoneLantern(b, { x: 3.8, z: 9.8, y: 0.0, scale: 0.92 });
  addCleanStele(b, { x: -11.6, z: 11.8, y: 0.0, scale: 1.0, facing: '+z' });
  addCleanBench(b, { x: -6.4, z: 8.8, y: 0.0, axis: 'x', style: 'granite' });
  addCleanBench(b, { x: -6.4, z: 13.6, y: 0.0, axis: 'x', style: 'timber' });

  addCleanPine(b, { x: -17.6, z: -15.4, y: 0.84, scale: 1.38, leanX: 0.35, leanZ: 0.25, seed: 211 });
  addCleanPine(b, { x: 17.6, z: -15.2, y: 0.84, scale: 1.42, leanX: -0.35, leanZ: 0.25, seed: 212 });
  addCleanPine(b, { x: -17.2, z: 13.8, y: 0.0, scale: 1.24, leanX: 0.30, leanZ: -0.20, seed: 213 });
  addCleanBroadleafTree(b, { x: 17.6, z: 4.8, y: 0.0, scale: 1.05, seed: 214, tint: 'zelkova' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/buyeo-neungsanri-tombs.glb');
  const stat = await exportHeritageGlb(b, { prefix: 'buyeo_neungsanri_tombs', outPath });
  stat.bytes = await packLeanGlb(outPath);
  return stat;
}

/**
 * 3) buyeo-naseong-east-gate:
 *    Buyeo Naseong Fortress East Gate Wall Park
 *    Deep -9.20 m rampart slope skirt, sweeping rammed-earth & stone Baekje fortress rampart,
 *    wide 7.6 m excavated East Gate (Dongmunji) road portal with foundation stones,
 *    flanking Baekje watchtower with closed paljak roof, stairs, stele, and native trees.
 */
async function buildNaseongEastGate() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.05 },
    emissive: [0.96, 0.80, 0.46],
    seed: 7303,
  });

  // 1) Deep Rampart Slope Plinth Skirt (40.4 x 32.4 m, minY = -9.20 m!)
  addTerrainPlinthSkirt(b, {
    x0: -19.5, x1: 19.5, z0: -15.5, z1: 15.5,
    topY: 0.0, skirtDepth: 9.20,
    topHex: PAL.turfMid, sideHex: '#6c655b', copingHex: PAL.graniteDark,
    batter: 0.70, courses: 4, topSurface: true,
  });

  // 2) Excavated East Gate Road Passage & Disjoint Approach Plaza (solid 3D slabs flush at y = 0.0)
  addBox(b, -3.7, 3.7, 0.0, 0.04, -14.8, 14.8, PAL.gravelLight, BUCKET.MATTE);
  addBox(b, -15.6, -3.72, 0.0, 0.04, 6.2, 9.6, PAL.gravelMid, BUCKET.MATTE);
  addBox(b, 3.72, 15.6, 0.0, 0.04, 6.2, 9.6, PAL.gravelMid, BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    for (const pz of [-3.4, -1.6, 0.2]) {
      addBox(b, sx * 2.85 - 0.42, sx * 2.85 + 0.42, 0.0, 0.22, pz - 0.42, pz + 0.42, PAL.graniteBright, BUCKET.MATTE);
    }
  }

  // 3) Sweeping Sabi Baekje Rammed-Earth (Pan-chuk) & Stone Fortress Ramparts (exact contiguous courses, zero overlap!)
  for (const sx of [-1, 1]) {
    const wx0 = sx < 0 ? -19.0 : 3.8;
    const wx1 = sx < 0 ? -3.8 : 19.0;
    addTaperedBox(b, wx0, wx1, -5.4, 1.8, wx0, wx1, -4.8, 1.2, 0.0, 1.75, PAL.graniteMid, true, BUCKET.MATTE);
    addTaperedBox(b, wx0 + 0.12, wx1 - 0.12, -4.75, 1.15, wx0 + 0.18, wx1 - 0.18, -4.35, 0.75, 1.75, 2.35, PAL.rammedEarthA, false, BUCKET.MATTE);
    addTaperedBox(b, wx0 + 0.18, wx1 - 0.18, -4.35, 0.75, wx0 + 0.24, wx1 - 0.24, -3.95, 0.35, 2.35, 2.95, PAL.rammedEarthB, false, BUCKET.MATTE);
    addTaperedBox(b, wx0 + 0.24, wx1 - 0.24, -3.95, 0.35, wx0 + 0.28, wx1 - 0.28, -3.65, 0.05, 2.95, 3.50, PAL.rammedEarthC, true, BUCKET.MATTE);
    addBox(b, wx0 + 0.22, wx1 - 0.22, 3.46, 3.64, -3.72, 0.14, PAL.graniteLight, BUCKET.MATTE, { bottom: true });
    if (sx < 0) {
      for (let m = 0; m < 5; m++) {
        const mx0 = wx0 + 0.60 + m * 2.84;
        addBox(b, mx0, mx0 + 2.28, 3.62, 4.30, -0.32, 0.10, PAL.graniteBright, BUCKET.MATTE);
        addBox(b, mx0 - 0.04, mx0 + 2.32, 4.28, 4.42, -0.36, 0.14, PAL.giwaDark, BUCKET.MATTE, { bottom: true });
      }
    } else {
      for (const mx0 of [4.3, 16.0]) {
        addBox(b, mx0, mx0 + 2.3, 3.62, 4.30, -0.32, 0.10, PAL.graniteBright, BUCKET.MATTE);
        addBox(b, mx0 - 0.04, mx0 + 2.34, 4.28, 4.42, -0.36, 0.14, PAL.giwaDark, BUCKET.MATTE, { bottom: true });
      }
    }
  }

  for (const sx of [-1, 1]) {
    const jx0 = sx < 0 ? -4.7 : 3.7;
    const jx1 = sx < 0 ? -3.7 : 4.7;
    addBox(b, jx0, jx1, 0.0, 3.68, -4.6, 1.0, PAL.graniteDark, BUCKET.MATTE);
    addBox(b, jx0 - 0.06, jx1 + 0.06, 3.64, 3.84, -4.68, 1.08, PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  }

  addFlushStairs(b, {
    x0: -13.2, x1: -10.8, z0: -8.6, z1: -5.2, yBot: 0.0, yTop: 3.50, steps: 9,
    dir: '-z', stepHex: PAL.graniteBright, altHex: PAL.graniteLight, cheekHex: PAL.graniteDark,
  });
  addFlushStairs(b, {
    x0: 10.6, x1: 13.0, z0: -8.6, z1: -5.2, yBot: 0.0, yTop: 3.50, steps: 9,
    dir: '-z', stepHex: PAL.graniteBright, altHex: PAL.graniteLight, cheekHex: PAL.graniteDark,
  });

  // 4) Flanking Baekje Watchtower / Guard Pavilion atop East Rampart (cx = 11.4, cz = -1.8, baseY = 3.64)
  const wtCx = 11.4, wtCz = -1.8, wtY = 3.64;
  addBox(b, 7.6, 15.2, wtY - 0.04, wtY + 0.24, -3.65, 0.05, PAL.graniteLight, BUCKET.MATTE);
  const wtDeck = wtY + 0.24;

  const wtRoof = addClosedPaljakRoof(b, {
    cx: wtCx, cz: wtCz,
    eaveX: 4.9, eaveZ: 3.2, ridgeX: 2.7,
    eaveH: 6.18, ridgeH: 8.10, topH: 8.40,
    eaveLift: 0.28, ridgeLift: 0.14, roofThick: 0.34,
    xSegs: 2, zSegs: 2, gableSplit: 0.46,
  });

  const wtColXs = [8.0, 10.25, 12.55, 14.8];
  const wtColZs = [-3.35, -0.25];
  let wtMinTop = Infinity;
  for (const px of wtColXs) {
    for (const pz of wtColZs) {
      let maxSoff = -Infinity, minTop = Infinity;
      for (const [ox, oz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) {
        maxSoff = Math.max(maxSoff, wtRoof.meshBotY(px + ox, pz + oz));
        minTop = Math.min(minTop, wtRoof.meshTopY(px + ox, pz + oz));
      }
      const cTop = (maxSoff + minTop) * 0.5;
      wtMinTop = Math.min(wtMinTop, cTop);
      addBox(b, px - 0.19, px + 0.19, wtDeck, wtDeck + 0.22, pz - 0.19, pz + 0.19, PAL.graniteDark, BUCKET.MATTE);
      addPillar(b, px - 0.13, px + 0.13, wtDeck + 0.20, cTop, pz - 0.13, pz + 0.13, PAL.crimson, BUCKET.MATTE);
    }
  }
  const wtBeamTop = Math.min(wtMinTop - 0.04, wtRoof.meshTopY(wtCx, -0.25) - 0.10);
  // Inset tie beams 35 mm inside column faces (±0.095 vs ±0.13)
  addBox(b, 8.0, 14.8, wtBeamTop - 0.28, wtBeamTop, -0.345, -0.155, PAL.celadon, BUCKET.MATTE, { bottom: true });
  addBox(b, 8.0, 14.8, wtBeamTop - 0.28, wtBeamTop, -3.445, -3.255, PAL.celadon, BUCKET.MATTE, { bottom: true });

  addBox(b, 9.6, 13.2, wtDeck, wtBeamTop - 0.26, -2.85, -0.75, PAL.plasterWarm, BUCKET.MATTE);
  addSolidHanjiDoors(b, {
    u0: 10.0, u1: 12.8, y0: wtDeck + 0.24, y1: wtBeamTop - 0.42, wallCoord: -0.75,
    face: '+z', bays: 2, glowHex: PAL.glowWarm,
  });
  addSolidHanjiDoors(b, {
    u0: 10.0, u1: 12.8, y0: wtDeck + 0.24, y1: wtBeamTop - 0.42, wallCoord: -2.85,
    face: '-z', bays: 2, glowHex: PAL.glowWarm,
  });

  // 5) Heritage Stele, Lanterns, Benches & Native Pines / Zelkova
  addCleanStele(b, { x: -12.6, z: 9.8, y: 0.0, scale: 1.0, facing: '+z' });
  addCleanStoneLantern(b, { x: -5.4, z: 11.4, y: 0.0, scale: 0.90 });
  addCleanStoneLantern(b, { x: 5.4, z: 11.4, y: 0.0, scale: 0.90 });
  addCleanBench(b, { x: 9.2, z: 10.6, y: 0.0, axis: 'x', style: 'timber' });
  addCleanBench(b, { x: -8.6, z: 10.6, y: 0.0, axis: 'x', style: 'granite' });

  addCleanPine(b, { x: -15.6, z: -11.4, y: 0.0, scale: 1.15, leanX: 0.40, leanZ: 0.22, seed: 301 });
  addCleanPine(b, { x: 15.8, z: -11.6, y: 0.0, scale: 1.12, leanX: -0.38, leanZ: 0.24, seed: 302 });
  addCleanBroadleafTree(b, { x: -15.0, z: 11.8, y: 0.0, scale: 0.96, seed: 303, tint: 'zelkova' });
  addCleanBroadleafTree(b, { x: 15.2, z: 11.4, y: 0.0, scale: 1.02, seed: 304, tint: 'zelkova' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/buyeo-naseong-east-gate.glb');
  const stat = await exportHeritageGlb(b, { prefix: 'buyeo_naseong_east_gate', outPath });
  stat.bytes = await packLeanGlb(outPath);
  return stat;
}

/**
 * 4) hwasun-dolmen-park:
 *    Hwasun Dolmen Site Park
 *    Giant Pingmaebawi megalith capstone dolmen, 5 varied table & capstone dolmens,
 *    wedge-cut quarry rock outcrop, 2 conical Bronze Age thatched pit-dwellings with warm hearth glow,
 *    interpretive gravel trails, timber viewing rails, lanterns, and valley pines.
 */
async function buildHwasunDolmenPark() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.76, metal: 0.04 },
    emissive: [0.95, 0.78, 0.44],
    seed: 7304,
  });

  addTerrainPlinthSkirt(b, {
    x0: -20.5, x1: 20.5, z0: -18.0, z1: 18.0,
    topY: 0.0, skirtDepth: 6.40,
    topHex: PAL.turfMid, sideHex: '#797268', copingHex: PAL.graniteMid,
    batter: 0.60, courses: 3, topSurface: true,
  });

  // Disjoint solid 3D gravel interpretive paths (flush at y = 0.0)
  addBox(b, -2.6, 2.6, 0.0, 0.04, 4.22, 17.2, PAL.gravelLight, BUCKET.MATTE);
  addBox(b, -14.8, 14.8, 0.0, 0.04, 1.4, 4.2, PAL.gravelLight, BUCKET.MATTE);
  addBox(b, -7.8, 5.4, 0.0, 0.04, -8.8, 1.38, PAL.gravelMid, BUCKET.MATTE);

  // Exhibit within the existing park, not a surveyed map placement. Keep the
  // hero's metre scale, five supports and inscription facing the visitor path.
  const source = await new NodeIO().read(path.join(REPO_ROOT, 'public/models/heroes/hwasun-pingmaebawi-dolmen.glb'));
  const [stone] = source.getRoot().listMeshes()[0].listPrimitives();
  const surface = b.buckets[BUCKET.MATTE];
  const first = surface.pos.length / 3;
  const points = stone.getAttribute('POSITION');
  const normals = stone.getAttribute('NORMAL');
  const colors = stone.getAttribute('COLOR_0');
  // Estimated pale flecks and runoff, following the two dated approaches
  // in the source audit. Bake them before simplifying so a few small patches
  // survive on the crest, beside the carved field and along the lower seam.
  const flecks = [
    // centre in local metres, horizontal and vertical radii, brightness
    [-2.28, 1.62, 2.21, .12, .33, .49], [-2.25, 2.2, 2.23, .09, .16, .12],
    [-2.91, .90, 1.76, .16, .19, .24], [-2.99, .65, 1.56, .20, .20, .36],
    [-1.70, 3.69, 1.95, .15, .16, .50], [-.50, 3.06, 2.45, .17, .20, .31],
    [-.10, 3.52, 1.51, .15, .13, .45], [1.21, 2.26, 2.34, .14, .26, .46],
    [2.89, 2.31, 1.48, .13, .21, .21], [2.73, .88, 1.96, .13, .24, .34],
    [2.61, 1.50, 2.03, .11, .18, .33], [3.46, 1.06, .70, .18, .28, .25],
  ];
  function weather(i, x, y, z, [r, g, b]) {
    if (y < .36 || (x > .05 && x < 1.06 && y > 1.34 && y < 3.02 && z > 2)) return [r, g, b];
    let lichen = 0;
    for (const [cx, cy, cz, w, h, gain] of flecks) {
      const d = ((x - cx) ** 2 + (z - cz) ** 2) / (w * w) + ((y - cy) / h) ** 2;
      if (d < 1.95 && gain > .31) locked[i] = 1;
      lichen = Math.max(lichen, gain * Math.exp(-1.33 * d));
    }
    const u = x + .12 * z + .045 * Math.sin(4 * y + 3 * x) + .018 * Math.sin(14 * y);
    const flow = Math.sin(15 * u - 2 * Math.cos(2 * u)) * .5 + .5;
    const base = Math.max(0, 1.35 - y);
    const seam = z > 1.8
      ? Math.max(0, 1 - Math.abs(u + 2.03) * 5) * Math.max(0, Math.min(1, 3.2 - y))
      : 0;
    if (seam > .59 && y > .58) locked[i] = 1;
    const shade = Math.max(.24, .87 + .57 * (g - .1) - .49 * seam - .33 * base + .44 * (flow - .5));
    const pale = .53 * lichen + .125 * base * flow ** 4;
    return [(.64 * r + .36 * g) * shade + pale, g * shade + 1.02 * pale, (.62 * b + .38 * g) * shade + .93 * pale];
  }

  // Simplify the exhibit only. Hold the panel, the contacts, the dimensional
  // extremes and the brightest mineral spots. Retain the source normals.
  const locked = new Uint8Array(points.getCount());
  const attributes = new Float32Array(points.getCount() * 6);
  for (let i = 0; i < points.getCount(); i++) {
    const [x, y, z] = points.getElement(i, []);
    const panel = x > 0 && x < 1.08 && y > 1.20 && y < 2.9 && z > 2;
    locked[i] = panel || y < .01 || y > 4.299 || Math.abs(x) > 3.649 || Math.abs(z) > 2.499;
    attributes.set(normals.getElement(i, []), 6 * i);
    const rgb = weather(i, x, y, z, colors.getElement(i, []));
    if (Math.abs(z) < .2 && y > 2.5 && Math.abs(x) > 2.5) locked[i] = 1;
    attributes.set(rgb, 6 * i + 3);
  }
  await MeshoptSimplifier.ready;
  const [indices] = MeshoptSimplifier.simplifyWithAttributes(
    Uint32Array.from(stone.getIndices().getArray()), points.getArray(), 3,
    attributes, 6, [.045, .045, .045, .27, .27, .27], locked, 2200 * 3, .05, ['RegularizeLight']
  );
  const remap = new Map();
  for (const i of new Set(indices)) {
    remap.set(i, first + remap.size);
    const [x, y, z] = points.getElement(i, []);
    const tint = attributes.subarray(6 * i + 3, 6 * i + 6);
    surface.pos.push(x - 1.2, y + .04, z - 3.8);
    surface.norm.push(...normals.getElement(i, []));
    surface.color.push(...tint);
  }
  for (const i of indices) surface.idx.push(remap.get(i));

  addTimberRailing(b, { x0: -6.8, z0: 0.8, x1: 4.4, z1: 0.8, y: 0.0, height: 0.88, postStep: 2.8 });
  addTimberRailing(b, { x0: -6.8, z0: -8.2, x1: 4.4, z1: -8.2, y: 0.0, height: 0.88, postStep: 2.8 });
  addTimberRailing(b, { x0: -6.8, z0: -8.2, x1: -6.8, z1: 0.8, y: 0.0, height: 0.88, postStep: 3.0, skipFirstPost: true, skipLastPost: true });
  addTimberRailing(b, { x0: 4.4, z0: -8.2, x1: 4.4, z1: 0.8, y: 0.0, height: 0.88, postStep: 3.0, skipFirstPost: true, skipLastPost: true });

  const dolmens = [
    { cx: -12.4, cz: -8.6, rx: 2.25, rz: 1.65, thick: 0.95, supH: 1.45, ry: 0.35, table: true },
    { cx: 11.2, cz: -9.8, rx: 2.60, rz: 2.05, thick: 1.28, supH: 0.85, ry: -0.28, table: false },
    { cx: 5.6, cz: -12.4, rx: 2.05, rz: 1.60, thick: 1.05, supH: 0.92, ry: 0.52, table: false },
    { cx: -12.8, cz: 7.4, rx: 2.40, rz: 1.85, thick: 1.12, supH: 1.15, ry: -0.40, table: true },
    { cx: 12.6, cz: -1.8, rx: 2.30, rz: 1.75, thick: 1.18, supH: 0.82, ry: 0.22, table: false },
  ];
  for (const d of dolmens) {
    if (d.table) {
      addDolmenSupport(b, { cx: d.cx, cz: d.cz - 0.72, y0: -0.08, y1: d.supH + 0.14, halfX: d.rx * 0.65, halfZ: 0.24, ry: d.ry });
      addDolmenSupport(b, { cx: d.cx, cz: d.cz + 0.72, y0: -0.08, y1: d.supH + 0.14, halfX: d.rx * 0.65, halfZ: 0.24, ry: d.ry });
    } else {
      addDolmenSupport(b, { cx: d.cx - 0.72, cz: d.cz - 0.42, y0: -0.08, y1: d.supH + 0.14, halfX: 0.55, halfZ: 0.42, ry: d.ry });
      addDolmenSupport(b, { cx: d.cx + 0.72, cz: d.cz + 0.38, y0: -0.08, y1: d.supH + 0.14, halfX: 0.55, halfZ: 0.42, ry: d.ry });
    }
    addDolmenCapstone(b, {
      cx: d.cx, cz: d.cz, baseY: d.supH, rx: d.rx, rz: d.rz, thick: d.thick, ry: d.ry,
      tiltX: 0.04, tiltZ: -0.03,
    });
  }

  addTaperedBox(b, -18.2, -10.8, -16.6, -12.4, -17.4, -11.4, -16.0, -13.0, 0.0, 2.20, PAL.graniteDark, true, BUCKET.MATTE);
  addTaperedBox(b, -16.8, -12.0, -16.2, -13.2, -16.0, -12.6, -15.6, -13.6, 2.20, 3.65, PAL.graniteMid, true, BUCKET.MATTE);
  addBox(b, -14.8, -11.8, 0.0, 1.38, -12.6, -11.2, PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -14.5, -12.1, 1.34, 1.62, -12.1, -11.8, PAL.shaleDark, BUCKET.MATTE);

  addBronzeAgeHut(b, { cx: 13.8, cz: 10.6, y: 0.0, r: 2.55, h: 4.10, entryDir: '-x' });
  addBronzeAgeHut(b, { cx: 7.4, cz: 12.8, y: 0.0, r: 2.15, h: 3.55, entryDir: '-x' });

  addCleanStele(b, { x: -6.2, z: 12.8, y: 0.0, scale: 1.0, facing: '+z' });
  addCleanStoneLantern(b, { x: -3.8, z: 10.2, y: 0.0, scale: 0.88 });
  addCleanStoneLantern(b, { x: 3.8, z: 10.2, y: 0.0, scale: 0.88 });
  addCleanBench(b, { x: -9.8, z: 12.4, y: 0.0, axis: 'x', style: 'timber' });
  addCleanBench(b, { x: 1.0, z: 6.2, y: 0.0, axis: 'x', style: 'granite' });

  addCleanPine(b, { x: -17.2, z: -4.2, y: 0.0, scale: 1.38, leanX: 0.35, leanZ: 0.25, seed: 401 });
  addCleanPine(b, { x: 17.0, z: -13.8, y: 0.0, scale: 1.36, leanX: -0.38, leanZ: 0.22, seed: 402 });
  addCleanPine(b, { x: -16.8, z: 13.6, y: 0.0, scale: 1.26, leanX: 0.32, leanZ: -0.22, seed: 403 });
  addCleanBroadleafTree(b, { x: 17.4, z: 2.8, y: 0.0, scale: 1.04, seed: 404, tint: 'zelkova' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/hwasun-dolmen-park.glb');
  const stat = await exportHeritageGlb(b, { prefix: 'hwasun_dolmen_park', outPath, millimetres: true });
  stat.bytes = markHeritageGlb('hwasun-dolmen-park', outPath);
  return stat;
}

/**
 * 5) ulsan-bangudae-petroglyphs:
 *    Ulsan Bangucheon Bangudae Petroglyphs Observatory Park (2025 UNESCO)
 *    Stratified Bangudae cliff with a textured 10 x 4 m face, stream channel,
 *    raised north timber observation deck with viewing telescopes & sheltered pavilion.
 */
async function buildBangudaePetroglyphs() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.08 },
    emissive: [0.95, 0.80, 0.48],
    seed: 7305,
  });

  addTerrainPlinthSkirt(b, {
    x0: -19.0, x1: 19.0, z0: -16.0, z1: 16.0,
    topY: 0.0, skirtDepth: 6.40,
    topHex: '#635e56', sideHex: '#59554f', copingHex: PAL.graniteDark,
    batter: 0.60, courses: 3, topSurface: true,
  });

  const uv=riverCliff(b);
  // The stream and the deck need to clear the sloping game terrain.
  addBox(b,-18.8,18.8,0,1.37,-1.8,4.13,0x456466);
  const rand=mulberry32(1971);
  for(let i=0;i<95;i++){
    const x=rand()*36-18,z=rand()*5-1.48;
    addBox(b,x-.18,x+.18,1.368,1.376,z,z+.03,i%2?0x5d7874:0x3c5c60,BUCKET.MATTE);
  }
  for(let i=0;i<41;i++){
    const x=i*.89-17.8;
    addBlob(b,{x,y:1.26,z:3.98+rand()*.25,rx:.34+rand()*.39,ry:.19+rand()*.36,rz:.43,sub:0,seed:i+9,hex:0x665d54});
  }
  addBox(b,-18.8,18.8,0,2.85,-15.8,-1.8,PAL.graniteDark,BUCKET.MATTE);
  for(let i=0;i<3;i++)addBox(b,-2,2,0,3.12-i*.17,-15.8-(i+1)*.32,-15.8-i*.32,PAL.graniteMid);
  const start=b.buckets.map(bucket=>bucket.pos.length);

  // 4) Raised North Riverside Terrace & Timber Observation Deck (z: -15.8..-1.8, y: 0.0..0.44)
  addBox(b, -18.8, 18.8, 0.0, 0.44, -15.8, -1.8, PAL.turfMid, BUCKET.MATTE);
  addBox(b, -11.2, 11.2, 0.44, 0.48, -15.2, -5.82, PAL.gravelLight, BUCKET.MATTE);
  addBox(b, -11.4, 11.4, 0.44, 0.56, -5.8, -1.85, PAL.cedarLight, BUCKET.MATTE);
  for (const px of [-10.6, -5.3, 0.0, 5.3, 10.6]) {
    addPillar(b, px - 0.14, px + 0.14, 0.0, 0.46, -2.18, -1.90, PAL.hanokDark, BUCKET.MATTE);
  }
  // Leave the central sight line between the posts clear.
  for(let i=0;i<=9;i++){
    const x=11.2*(2*i/9-1);
    addBox(b,x-.058,x+.058,.56,1.52,-2.08,-1.96,PAL.hanokDark);
  }
  addBox(b,-11.2,11.2,1.47,1.52,-2.07,-1.97,PAL.cedarDark);
  for(const y of [.78,1.02,1.26])addBox(b,-11.2,11.2,y,y+.013,-2.03,-2.01,PAL.bronzeDark);
  addTimberRailing(b, { x0: -11.2, z0: -5.6, x1: -11.2, z1: -2.02, y: 0.56, height: 0.96, postStep: 1.8, skipLastPost: true });
  addTimberRailing(b, { x0: 11.2, z0: -5.6, x1: 11.2, z1: -2.02, y: 0.56, height: 0.96, postStep: 1.8, skipLastPost: true });

  for (const tx of [-4.2, 4.2]) {
    addPolyFrustum(b, { cx: tx, cz: -3.2, y0: 0.54, y1: 1.72, r0: 0.14, r1: 0.08, sides: 6, hex: PAL.bronzeDark });
    addBox(b, tx - 0.16, tx + 0.16, 1.66, 1.92, -3.65, -2.75, '#4c4943', BUCKET.MATTE, { bottom: true });
    addBox(b, tx - 0.11, tx + 0.11, 1.72, 1.86, -2.78, -2.56, PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  }

  // 5) Sheltered Viewing Pavilion on North Observation Plaza (x: -7.6..+7.6, z: -13.2..-7.4)
  addBox(b, -7.6, 7.6, 0.44, 0.72, -13.2, -7.4, PAL.graniteMid, BUCKET.MATTE);
  const pvRoof = addClosedMatbaeRoof(b, {
    x0: -8.3, x1: 8.3, z0: -13.8, z1: -6.8,
    eaveY: 3.85, ridgeY: 5.35, finialTopY: 5.55,
    axis: 'x', roofThick: 0.34,
  });
  for (const px of [-6.9, -2.3, 2.3, 6.9]) {
    for (const pz of [-12.5, -8.1]) {
      const cTop = (pvRoof.botY(pz) + pvRoof.topY(pz)) * 0.5;
      addBox(b, px - 0.22, px + 0.22, 0.70, 0.94, pz - 0.22, pz + 0.22, PAL.graniteDark, BUCKET.MATTE);
      addPillar(b, px - 0.14, px + 0.14, 0.92, cTop, pz - 0.14, pz + 0.14, PAL.hanokPine, BUCKET.MATTE);
    }
  }
  const pvBeamY = pvRoof.botY(-8.1) - 0.02;
  // Inset tie beams 40 mm inside column faces (±0.10 vs ±0.14)
  addBox(b, -6.9, 6.9, pvBeamY - 0.26, pvBeamY, -8.20, -8.00, PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -6.9, 6.9, pvBeamY - 0.26, pvBeamY, -12.60, -12.40, PAL.hanokDark, BUCKET.MATTE, { bottom: true });

  // Keep the central approach open, facing the river.
  addBox(b,3.02,6.13,.72,2.48,-11.4,-10.95,PAL.bronzeDark);
  addBox(b,3.15,6,1.04,2.28,-10.98,-10.88,PAL.glowSoft,BUCKET.GLOW);
  for(let i=0;i<22;i++){
    const z=-5.8+i*.179;
    addBox(b,-11.4,11.4,.556,.58,z,z+.17,i%3?PAL.cedarLight:PAL.cedarDark);
  }

  // 6) Stele, Stone Lanterns, Benches & Riverside Pines + Willows
  addCleanStele(b, { x: -13.6, z: -11.2, y: 0.44, scale: 0.95, facing: '-z' });
  addCleanStoneLantern(b, { x: -10.0, z: -13.8, y: 0.44, scale: 0.86 });
  addCleanStoneLantern(b, { x: 10.0, z: -13.8, y: 0.44, scale: 0.86 });
  addCleanBench(b, { x: -13.8, z: -6.8, y: 0.44, axis: 'x', style: 'timber' });
  addCleanBench(b, { x: 13.8, z: -6.8, y: 0.44, axis: 'x', style: 'timber' });

  addCleanBroadleafTree(b, { x: -15.6, z: -3.8, y: 0.44, scale: 1.02, seed: 501, tint: 'willow' });
  addCleanBroadleafTree(b, { x: 15.8, z: -3.6, y: 0.44, scale: 1.06, seed: 502, tint: 'willow' });
  addCleanPine(b, { x: -15.8, z: -13.4, y: 0.44, scale: 1.15, leanX: 0.35, leanZ: 0.20, seed: 503 });
  addCleanPine(b, { x: 15.6, z: -13.2, y: 0.44, scale: 1.12, leanX: -0.35, leanZ: 0.20, seed: 504 });

  for(const [i,bucket] of b.buckets.entries()){
    for(let k=start[i]+1;k<bucket.pos.length;k+=3)bucket.pos[k]+=2.85;
  }
  const outPath = path.join(REPO_ROOT, 'public/models/heroes/ulsan-bangudae-petroglyphs.glb');
  const stat = await exportHeritageGlb(b, { prefix: 'ulsan_bangudae_petroglyphs', outPath });
  await shadeCliff(outPath,uv);
  stat.bytes=fs.statSync(outPath).size;
  return stat;
}

// ============================================================================
// 4. Master Site Specifications & Batch Manifest Writer
// ============================================================================

const buildMagoksaDaegwangbojeon=()=>buildMagoksa(addCleanPine);

async function main() {
  const siteSpecs = [
    {
      id: 'buyeo-busosanseong-nakhwaam',
      name: '부여 부소산성 백화정과 낙화암 공원',
      enName: 'Buyeo Busosanseong Baekhwajeong & Nakhwaam Cliff Park',
      gu: '충남 부여군',
      enGu: 'Buyeo, Chungnam',
      lat: 36.29094,
      lon: 126.91282,
      hx: 18.5,
      hz: 16.5,
      exR: 28,
      metaR: 27,
      tcR: 29,
      yOff: -0.35,
      maxSkirtY: -9.0,
      coll: [
        [-5.2, 5.2, -14.8, -3.6, 9.4],
        [-16.8, -5.8, -15.8, -8.8, 3.2],
        [5.8, 16.8, -15.8, -8.8, 3.0],
        [-17.8, -7.4, -4.6, -1.6, 3.2],
        [7.4, 17.8, -4.6, -1.6, 3.2],
        [-14.5, -10.5, 4.5, 8.5, 5.5],
      ],
      notes: 'Original procedural GLB exterior of Buyeo Busosanseong Baekhwajeong and Nakhwaam Cliff Park (UNESCO World Heritage Baekje Historic Areas, Historic Site No. 5) in Buyeo, Chungnam, generated by scripts/gen-baekje-dolmen-sansa-bangucheon-unesco.mjs. Stepped dark-granite Nakhwaam cliff crag with deep mountain skirt, carved rock inscription tablet, hexagonal Baekhwajeong pavilion with crimson columns, dancheong frieze, watertight closed hexagonal giwa roof, lotus finial, and warm hanging lantern, flanking Busosanseong stone fortress ramparts with merlons, timber cliffside overlook rails, heritage stele, stone lanterns, granite benches, cliffside Korean red pines, and autumn maples are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildBusosanseongNakhwaam,
    },
    {
      id: 'buyeo-neungsanri-tombs',
      name: '부여 능산리 고분군 공원',
      enName: 'Buyeo Royal Tombs in Neungsan-ri Park',
      gu: '충남 부여군',
      enGu: 'Buyeo, Chungnam',
      lat: 36.27611,
      lon: 126.94250,
      hx: 20.5,
      hz: 18.0,
      exR: 30,
      metaR: 29,
      tcR: 31,
      yOff: -0.25,
      maxSkirtY: -6.2,
      coll: [
        [-16.8, -7.6, -15.4, -6.6, 5.4],
        [-4.8, 4.8, -15.6, -6.4, 5.7],
        [7.6, 16.8, -15.4, -6.6, 5.4],
        [-16.4, -7.6, -4.4, 4.0, 4.4],
        [-4.4, 4.4, -4.4, 4.0, 4.6],
        [7.6, 16.4, -4.4, 4.0, 4.4],
        [7.8, 17.0, 8.2, 14.6, 6.5],
        [-13.4, -10.2, 10.6, 13.0, 3.2],
      ],
      notes: 'Original procedural GLB exterior of Buyeo Royal Tombs in Neungsan-ri Park (UNESCO World Heritage Baekje Historic Areas, Historic Site No. 14) in Buyeo, Chungnam, generated by scripts/gen-baekje-dolmen-sansa-bangucheon-unesco.mjs. Six aligned Sabi Baekje royal tumuli arranged in two tiered rows of three with cut-granite retaining curb rings, granite terraced hillside stairway, axial granite ceremonial avenue, red spiked Hongsalmun spirit gate, Jaesil ritual pavilion with closed paljak giwa roof and warm glowing hanji doors, stone lanterns, heritage stele, benches, perimeter Korean red pines, and terrain plinth skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildNeungsanriTombs,
    },
    {
      id: 'buyeo-naseong-east-gate',
      name: '부여 나성 동문지 성벽공원',
      enName: 'Buyeo Naseong Fortress East Gate Wall Park',
      gu: '충남 부여군',
      enGu: 'Buyeo, Chungnam',
      lat: 36.27111,
      lon: 126.94000,
      hx: 19.5,
      hz: 15.5,
      exR: 28,
      metaR: 27,
      tcR: 29,
      yOff: -0.35,
      maxSkirtY: -9.0,
      coll: [
        [-19.2, -3.8, -5.8, 1.8, 4.4],
        [3.8, 19.2, -5.8, 1.8, 8.4],
        [-15.2, -10.8, 7.6, 11.6, 5.2],
      ],
      notes: 'Original procedural GLB exterior of Buyeo Naseong Fortress East Gate Wall Park (UNESCO World Heritage Baekje Historic Areas, Historic Site No. 58) in Buyeo, Chungnam, generated by scripts/gen-baekje-dolmen-sansa-bangucheon-unesco.mjs. Outer Sabi Baekje capital defense wall built in layered rammed-earth pan-chuk courses atop battered dressed-granite revetment with deep rampart slope skirt, wide excavated East Gate Dongmunji road portal with exposed granite pillar foundation stones, rear granite rampart stairways, flanking watchtower guard pavilion with closed paljak giwa roof and warm glowing windows, interpretive stele, stone lanterns, benches, and native pines and zelkova trees are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildNaseongEastGate,
    },
    {
      id: 'hwasun-dolmen-park',
      name: '화순 고인돌 유적 공원',
      enName: 'Hwasun Dolmen Site Park',
      gu: '전남 화순군',
      enGu: 'Hwasun, Jeonnam',
      lat: 34.98639,
      lon: 126.91944,
      hx: 20.5,
      hz: 18.0,
      exR: 30,
      metaR: 29,
      tcR: 31,
      yOff: -0.25,
      maxSkirtY: -6.2,
      coll: [
        [-6.2, 3.8, -7.8, 0.4, 4.9],
        [-17.8, -9.2, -16.2, -7.2, 4.0],
        [3.2, 14.2, -14.4, -7.6, 3.2],
        [-15.4, -10.2, 5.4, 9.4, 2.6],
        [10.0, 15.2, -3.8, 0.2, 2.5],
        [4.6, 16.8, 7.6, 15.6, 4.2],
      ],
      notes: 'Original procedural GLB exterior of Hwasun Dolmen Site Park (UNESCO World Heritage Gochang, Hwasun and Ganghwa Dolmen Sites, Historic Site No. 410) in Hwasun, Jeonnam, generated by scripts/gen-baekje-dolmen-sansa-bangucheon-unesco.mjs. Simplified park exhibit derived from the original hwasun-pingmaebawi-dolmen model (7.30 x 5.00 x 4.00 m capstone, five supports, recessed inscription frame and estimated mineral stains and lichen, see audit/regional-landmarks/hwasun-pingmaebawi-dolmen.md). The exhibit position, orientation and path lighting are estimated. Surroundings including timber viewing rail, five satellite table-style and capstone-style Bronze Age dolmens, wedge-cut quarry rock-face demonstration outcrop, two conical Bronze Age thatched pit-dwellings with warm hearth doorway glow, gravel interpretive trails, heritage stele, stone lanterns, benches, valley Korean red pines, and terrain plinth skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildHwasunDolmenPark,
    },
    {
      id: 'ulsan-bangudae-petroglyphs',
      name: '울산 반구천 반구대 암각화 전망공원',
      enName: 'Ulsan Bangucheon Bangudae Petroglyphs Observatory Park',
      gu: '울산 울주군',
      enGu: 'Ulju, Ulsan',
      lat: 35.60419,
      lon: 129.17682,
      hx: 19.0,
      hz: 16.0,
      exR: 28,
      metaR: 27,
      tcR: 29,
      yOff: -0.25,
      maxSkirtY: -6.2,
      coll: [
        [-18.6,18.6,4.2,15.8,9.1],
        [-18.6,18.6,-2.04,4.2,4.12],
        [3,6.14,-11.4,-10.88,5.2],
        [-7.12,-6.68,-12.72,-12.28,7],
        [-7.12,-6.68,-8.32,-7.88,7],
        [-2.52,-2.08,-12.72,-12.28,7],
        [-2.52,-2.08,-8.32,-7.88,7],
        [2.08,2.52,-12.72,-12.28,7],
        [2.08,2.52,-8.32,-7.88,7],
        [6.68,7.12,-12.72,-12.28,7],
        [6.68,7.12,-8.32,-7.88,7],
        [-4.36,-4.04,-3.65,-2.56,4.6],
        [4.04,4.36,-3.65,-2.56,4.6]
      ],
      plat: [
        {"pts":[[-18.8,-15.8],[18.8,-15.8],[18.8,-1.8],[-18.8,-1.8]],"h":3.04},
        {"pts":[[-11.2,-15.2],[11.2,-15.2],[11.2,-5.82],[-11.2,-5.82]],"h":3.08},
        {"pts":[[-7.6,-13.2],[7.6,-13.2],[7.6,-7.4],[-7.6,-7.4]],"h":3.32},
        {"pts":[[-11.4,-5.8],[11.4,-5.8],[11.4,-1.85],[-11.4,-1.85]],"h":3.18},
        {"pts":[[-2,-16.12],[2,-16.12],[2,-15.8],[-2,-15.8]],"h":2.87},
        {"pts":[[-2,-16.44],[2,-16.44],[2,-16.12],[-2,-16.12]],"h":2.7},
        {"pts":[[-2,-16.76],[2,-16.76],[2,-16.44],[-2,-16.44]],"h":2.53}
      ],
      notes: "Original procedural exterior generated by scripts/gen-baekje-dolmen-sansa-bangucheon-unesco.mjs with scripts/lib/bangudae-cliff.mjs. Based on the published 10 x 4 m rock face size (https://ko.wikipedia.org/wiki/반구천의_암각화) and motif groupings in https://commons.wikimedia.org/wiki/File:Bangudae3.jpg. Whales, a hunting line, boats, deer and boars are illustrative, not a complete tracing. No photo pixels used. The stream, night lighting, shelter and observation deck are estimated and compressed to fit the game terrain.",
      build: buildBangudaePetroglyphs,
    },
    {
      id: 'gongju-magoksa-daegwangbojeon',
      name: '공주 마곡사 대광보전과 태화산 사찰숲',
      enName: 'Gongju Magoksa Daegwangbojeon & Taehwasan Temple Forest',
      gu: '충남 공주시',
      enGu: 'Gongju, Chungnam',
      ...magoksaSite,
      hx: 14,
      hz: 38,
      exR: 41,
      metaR: 41,
      tcR: 28,
      yOff: 0,
      maxSkirtY: -6.2,
      notes: 'Original procedural model of Gongju Magoksa created with scripts/lib/magoksa.mjs. Two halls aligned to building outlines from OpenStreetMap contributors, with a west altar facing east, patterned flower lattice, hipped roofs, stone retaining wall and stairs. Visual references on Wikimedia Commons: Magoksa_Deagwangbojeon.JPG, Magoksa_Daewoongjeon.JPG and 20140809_마곡사_대광보전.jpg. Dimensions, orientation, terrain, decoration and lighting estimated. No photo pixels used.',
      build: buildMagoksaDaegwangbojeon,
    },
  ];

  // Check Seoul 25-gu bbox & bakedChunks exclusion before generating
  const manifestDoc = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/chunks/manifest.json'), 'utf8'));
  const bakedChunks = manifestDoc.chunks || {};
  for (const s of siteSpecs) {
    const inSeoul25 = s.lat > 37.413 && s.lat < 37.715 && s.lon > 126.764 && s.lon < 127.184;
    if (inSeoul25) throw new Error(`${s.id}: coordinates inside Seoul 25-gu bbox`);
    const [sx, sz] = latLonToXZ(s.lat, s.lon, REPO_ROOT);
    const ck = `${Math.floor(sx / 500)},${Math.floor(sz / 500)}`;
    if (Object.prototype.hasOwnProperty.call(bakedChunks, ck)) {
      throw new Error(`${s.id}: coordinates land inside baked chunk ${ck}`);
    }
  }

  // Sample live Terrarium z14 DEM (center + 4 corners per site) in compact batches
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
  const demVals = sampleDemBatched(demPts, DEM_CACHE);

  const batchLandmarks = [];
  for (let i = 0; i < siteSpecs.length; i++) {
    const s = siteSpecs[i];
    const stats = await s.build();
    const subDem = demVals.slice(i * 5, i * 5 + 5);
    const temple = s.build === buildMagoksaDaegwangbojeon;
    // The courtyard uses the same terrace pad anchor as korea-atlas.json.
    const centerDemY = temple ? 116.67 : Number(subDem[0].toFixed(2));
    const minCornerDem = Math.min(...subDem);
    const maxCornerDem = Math.max(...subDem);

    const engraved=s.build===buildBangudaePetroglyphs;
    if (stats.bytes >= (temple?1536:engraved?1024:100) * 1024) {
      throw new Error(`${s.id}: GLB size ${stats.bytes} bytes exceeds model budget`);
    }
    if (stats.drawCalls !== (temple||engraved?3:2)) {
      throw new Error(`${s.id}: unexpected draw calls, got ${stats.drawCalls}`);
    }
    if (stats.minY > s.maxSkirtY) {
      throw new Error(`${s.id}: skirt minY=${stats.minY.toFixed(2)} > required ${s.maxSkirtY}`);
    }

    const halfDiag = Math.hypot(stats.spanX, stats.spanZ) / 2;
    const hVal = Number(stats.maxY.toFixed(1));
    if (s.metaR < Math.ceil(halfDiag)) {
      throw new Error(`${s.id}: meta.r=${s.metaR} < ceil(halfDiag)=${Math.ceil(halfDiag)}`);
    }

    // Write per-site CC-BY-SA-4.0 contribution manifest (origin is [lon, lat], longitude FIRST!)
    const contribManifest = {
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
    const contribPath = path.join(REPO_ROOT, 'contributions/assets', `${s.id}.json`);
    fs.writeFileSync(contribPath, JSON.stringify(contribManifest, null, 2) + '\n', 'utf8');

    batchLandmarks.push({
      hero: {
        id: s.id,
        name: s.name,
        gu: s.gu,
        lat: s.lat,
        lon: s.lon,
        h: hVal,
        exclusionRadius: s.exR,
        kr: 1,
        est: 1,
        ...(s.exclusionOutline ? {exclusionOutline:s.exclusionOutline} : {}),
      },
      demY: centerDemY,
      meta: {
        id: s.id,
        r: s.metaR,
        far: false,
        near: 1600,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.25,
        glb: `models/heroes/${s.id}.glb`,
        ry: s.ry ?? 0,
        coll: s.coll,
        ...(s.plat ? {plat:s.plat} : {}),
        yOff: s.yOff,
      },
      treeClear: [s.lat, s.lon, s.tcR, `지방 랜드마크 ${s.name}`],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });

    console.log(
      `[OK] ${s.id}: tris=${stats.triangles}, bytes=${stats.bytes} (${(stats.bytes / 1024).toFixed(1)} KB), `
      + `draws=${stats.drawCalls}, span=${stats.spanX.toFixed(1)}x${stats.spanZ.toFixed(1)}m, `
      + `halfDiag=${halfDiag.toFixed(2)}m, y=[${stats.minY.toFixed(2)}, ${stats.maxY.toFixed(2)}], `
      + `h=${hVal}, demY=${centerDemY} (${minCornerDem.toFixed(2)}..${maxCornerDem.toFixed(2)})`
    );
  }

  const batchDoc = {
    batch: 'baekje-dolmen-sansa-bangucheon-unesco',
    testFile: 'tests/baekje-dolmen-sansa-bangucheon-unesco.mjs',
    landmarks: batchLandmarks,
  };
  const batchPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/batches/baekje-dolmen-sansa-bangucheon-unesco.json');
  fs.mkdirSync(path.dirname(batchPath), { recursive: true });
  fs.writeFileSync(batchPath, JSON.stringify(batchDoc, null, 2) + '\n', 'utf8');
  console.log(`[OK] Wrote batch manifest: ${path.relative(REPO_ROOT, batchPath)}`);
}

if(process.argv.includes('--hwasun-only'))console.log(await buildHwasunDolmenPark());
else if(process.argv.includes('--bangudae-only'))console.log(await buildBangudaePetroglyphs());
else if(process.argv.includes('--magoksa-only'))console.log(await buildMagoksaDaegwangbojeon());
else await main();
