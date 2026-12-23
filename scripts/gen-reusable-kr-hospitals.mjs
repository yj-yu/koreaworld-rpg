// Procedural generator for 3 reusable Korean Regional University Hospital,
// Regional General Hospital, and Regional Public Medical Center archetype GLBs
// plus a declarative placement catalog across 18 major regional Korean hospitals
// and emergency medical centers outside Seoul.
//
// Builds:
//   1. public/models/heroes/shared-kr-hospital-univ.glb      (height ~36.0 m, ~54x34 m, ~55-85 KB, 2 draw calls)
//   2. public/models/heroes/shared-kr-hospital-regional.glb  (height ~24.0 m, ~46x30 m, ~55-85 KB, 2 draw calls)
//   3. public/models/heroes/shared-kr-hospital-medical.glb   (height ~16.5 m, ~38x26 m, ~50-80 KB, 2 draw calls)
//   4. contributions/assets/shared-kr-hospital-{univ,regional,medical}.json (CC-BY-SA-4.0)
//   5. scripts/regional-landmarks/reusable/hospitals.json    (18 regional Korean hospital placements)
//
// Run: TERRARIUM_CACHE=/tmp/terrarium_hospitals node scripts/gen-reusable-kr-hospitals.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import {
  BUCKET,
  createHeritageBuilder,
  exportHeritageGlb,
  hexToLinear,
  addBox,
  addTaperedBox,
  addPolyFrustum,
  addTerrainPlinthSkirt,
  addZelkovaTree,
  addKoreanPine,
  addGinkgoTree,
  addParkBench,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE_DIR = process.env.TERRARIUM_CACHE || '/tmp/terrarium_hospitals';
const MIN_CLEARANCE_M = 250;

const round2 = v => Math.round(v * 100) / 100;
const round3 = v => Math.round(v * 1000) / 1000;

const HOSP_PAL = Object.freeze({
  // Cladding & structural stone
  cladWhite: '#eef1f4',
  cladLight: '#dfe4ea',
  cladMid: '#c6cdd6',
  cladWarm: '#ebe6dc',
  cladWarmMid: '#d9d2c4',
  stoneLight: '#c4c0b8',
  stoneMid: '#9b978f',
  stoneDark: '#6f6c66',
  concreteSkirt: '#7c8188',
  concreteTop: '#cfd4da',
  concreteCoping: '#b3b9c1',
  asphalt: '#454a52',
  laneMark: '#e3e6ea',
  curbYellow: '#e5bc38',
  // Curtain wall glass & metallic frames
  glassDeep: '#355c7d',
  glassBlue: '#467498',
  glassLight: '#638fb2',
  mullionDark: '#2f3842',
  steelMid: '#55606c',
  steelLight: '#9ca6b0',
  // Hospital & emergency signage accents
  erRed: '#c62828',
  erRedBright: '#df332e',
  erGlowRed: '#ff4238',
  emblemWhite: '#f6f8fa',
  tealMain: '#247a74',
  tealDark: '#1b5f5a',
  tealLight: '#36948c',
  // Helipad markings
  heliPad: '#3a414b',
  heliRim: '#bfc6ce',
  heliWhite: '#f4f6f8',
  heliYellow: '#f2c429',
  windsockOrange: '#e65b28',
  // Night illumination & landscaping
  glowWarm: '#ffe5a6',
  glowSoft: '#ffd88a',
  glowLobby: '#ffedc0',
  glowBeacon: '#ffd25a',
  turfMid: '#4e7139',
  turfSun: '#618746',
  woodAccent: '#a27246',
});

// Compact shared-vertex 3-sided prism strut (6 verts, 6 tris) for columns, rails, and masts.
function addTriStrut(b, p0, p1, r, hex, bucket = 0) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  const len = Math.hypot(dx, dy, dz);
  if (!Number.isFinite(len) || len < 1e-4) return;
  const tx = dx / len, ty = dy / len, tz = dz / len;
  let ux, uy, uz;
  if (Math.abs(ty) > 0.9) {
    ux = 0; uy = tz; uz = -ty;
  } else {
    ux = -tz; uy = 0; uz = tx;
  }
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen; uy /= uLen; uz /= uLen;
  const vx = ty * uz - tz * uy;
  const vy = tz * ux - tx * uz;
  const vz = tx * uy - ty * ux;

  const col = hexToLinear(hex);
  const pos = [];
  const norm = [];
  const colors = [];
  for (const p of [p0, p1]) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const nx = ux * ca + vx * sa;
      const ny = uy * ca + vy * sa;
      const nz = uz * ca + vz * sa;
      pos.push(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r);
      norm.push(nx, ny, nz);
      colors.push(col[0], col[1], col[2]);
    }
  }
  const idx = [
    0, 1, 4, 0, 4, 3,
    1, 2, 5, 1, 5, 4,
    2, 0, 3, 2, 3, 5,
  ];
  b.pushIndexedMesh(bucket, pos, norm, colors, idx);
}

// Crisp medical cross emblem mounted flush on a vertical face (+Z, -Z, +X, or -X).
function addMedicalCrossEmblem(b, {
  cx, cy, cz, face = '+Z', size = 1.15, backing = true, glow = true,
} = {}) {
  const half = size * 0.5;
  const armW = size * 0.17;
  const pad = size * 0.68;
  const bk = glow ? BUCKET.GLOW : BUCKET.MATTE;
  const crossHex = glow ? HOSP_PAL.erGlowRed : HOSP_PAL.erRedBright;

  if (face === '+Z') {
    if (backing) {
      b.pushQuad(0,
        [cx - pad, cy - pad, cz + 0.02],
        [cx + pad, cy - pad, cz + 0.02],
        [cx + pad, cy + pad, cz + 0.02],
        [cx - pad, cy + pad, cz + 0.02],
        HOSP_PAL.emblemWhite
      );
    }
    const zf = cz + 0.05;
    b.pushQuad(bk, [cx - armW, cy - half, zf], [cx + armW, cy - half, zf], [cx + armW, cy + half, zf], [cx - armW, cy + half, zf], crossHex);
    b.pushQuad(bk, [cx - half, cy - armW, zf], [cx + half, cy - armW, zf], [cx + half, cy + armW, zf], [cx - half, cy + armW, zf], crossHex);
  } else if (face === '+X') {
    if (backing) {
      b.pushQuad(0,
        [cx + 0.02, cy - pad, cz + pad],
        [cx + 0.02, cy - pad, cz - pad],
        [cx + 0.02, cy + pad, cz - pad],
        [cx + 0.02, cy + pad, cz + pad],
        HOSP_PAL.emblemWhite
      );
    }
    const xf = cx + 0.05;
    b.pushQuad(bk, [xf, cy - half, cz + armW], [xf, cy - half, cz - armW], [xf, cy + half, cz - armW], [xf, cy + half, cz + armW], crossHex);
    b.pushQuad(bk, [xf, cy - armW, cz + half], [xf, cy - armW, cz - half], [xf, cy + armW, cz - half], [xf, cy + armW, cz + half], crossHex);
  } else if (face === '-X') {
    if (backing) {
      b.pushQuad(0,
        [cx - 0.02, cy - pad, cz - pad],
        [cx - 0.02, cy - pad, cz + pad],
        [cx - 0.02, cy + pad, cz + pad],
        [cx - 0.02, cy + pad, cz - pad],
        HOSP_PAL.emblemWhite
      );
    }
    const xf = cx - 0.05;
    b.pushQuad(bk, [xf, cy - half, cz - armW], [xf, cy - half, cz + armW], [xf, cy + half, cz + armW], [xf, cy + half, cz - armW], crossHex);
    b.pushQuad(bk, [xf, cy - armW, cz - half], [xf, cy - armW, cz + half], [xf, cy + armW, cz + half], [xf, cy + armW, cz - half], crossHex);
  }
}

// Rooftop hospital helipad deck (doctor-heli pad) with white circle, bold yellow H,
// optional elevated structural steel piers, perimeter safety rails, beacon lights, and windsock.
function addHelipadDeck(b, {
  cx = 0, cz = 0, yRoof = 20, yDeck = 21.4, radius = 5.6,
  elevated = true, addWindsock = true,
} = {}) {
  const sides = 12;
  const padThick = 0.34;
  // Supporting steel piers + ring beam if elevated above the roof slab.
  if (elevated && yDeck - padThick > yRoof + 0.1) {
    const legR = radius * 0.68;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const lx = cx + Math.cos(a) * legR;
      const lz = cz + Math.sin(a) * legR;
      addTriStrut(b, [lx, yRoof, lz], [lx, yDeck - padThick + 0.04, lz], 0.22, HOSP_PAL.steelMid, 0);
      const aNext = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6;
      const nx = cx + Math.cos(aNext) * legR;
      const nz = cz + Math.sin(aNext) * legR;
      addTriStrut(b, [lx, yRoof + 0.25, lz], [nx, yDeck - padThick - 0.05, nz], 0.09, HOSP_PAL.steelLight, 0);
    }
  }

  // Outer concrete/steel deck rim & dark-slate octagonal/12-sided landing pad.
  addPolyFrustum(b, {
    cx, cz, y0: yDeck - padThick, y1: yDeck,
    r0: radius * 0.98, r1: radius, sides,
    hex: HOSP_PAL.heliRim, capTop: true, capBot: false,
  });
  addPolyFrustum(b, {
    cx, cz, y0: yDeck, y1: yDeck + 0.04,
    r0: radius * 0.92, r1: radius * 0.92, sides,
    hex: HOSP_PAL.heliPad, capTop: true, capBot: false,
  });

  // Crisp white landing circle ring (shared-vertex quad ring slightly above pad).
  const yMark = yDeck + 0.07;
  const rOut = radius * 0.78;
  const rIn = radius * 0.67;
  const pos = [], norm = [], col = [], idx = [];
  const cWhite = hexToLinear(HOSP_PAL.heliWhite);
  for (let i = 0; i <= sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    pos.push(cx + ca * rIn, yMark, cz + sa * rIn, cx + ca * rOut, yMark, cz + sa * rOut);
    norm.push(0, 1, 0, 0, 1, 0);
    col.push(cWhite[0], cWhite[1], cWhite[2], cWhite[0], cWhite[1], cWhite[2]);
    if (i < sides) {
      const k = i * 2;
      idx.push(k, k + 2, k + 3, k, k + 3, k + 1);
    }
  }
  b.pushIndexedMesh(0, pos, norm, col, idx);

  // Bold yellow H marking centered on the helipad (with crisp white border outline).
  const hHalfX = radius * 0.34;
  const hHalfZ = radius * 0.42;
  const barW = radius * 0.11;
  const yH = yDeck + 0.09;
  const pushFlat = (x0, x1, z0, z1, y, hex) => {
    b.pushQuad(0, [cx + x0, y, cz + z1], [cx + x1, y, cz + z1], [cx + x1, y, cz + z0], [cx + x0, y, cz + z0], hex, [0, 1, 0]);
  };
  // Subtle white backing shadow strip + vivid yellow H bars.
  pushFlat(-hHalfX - 0.10, -hHalfX + barW + 0.10, -hHalfZ - 0.10, hHalfZ + 0.10, yMark + 0.005, HOSP_PAL.heliWhite);
  pushFlat(hHalfX - barW - 0.10, hHalfX + 0.10, -hHalfZ - 0.10, hHalfZ + 0.10, yMark + 0.005, HOSP_PAL.heliWhite);
  pushFlat(-hHalfX + barW, hHalfX - barW, -barW * 0.65 - 0.08, barW * 0.65 + 0.08, yMark + 0.005, HOSP_PAL.heliWhite);

  pushFlat(-hHalfX, -hHalfX + barW, -hHalfZ, hHalfZ, yH, HOSP_PAL.heliYellow);
  pushFlat(hHalfX - barW, hHalfX, -hHalfZ, hHalfZ, yH, HOSP_PAL.heliYellow);
  pushFlat(-hHalfX + barW * 0.5, hHalfX - barW * 0.5, -barW * 0.58, barW * 0.58, yH, HOSP_PAL.heliYellow);

  // Perimeter safety net frame + 8 glowing amber perimeter beacon lights.
  const railR = radius * 1.07;
  const railY = yDeck + 0.22;
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2;
    const a1 = ((i + 1) / 8) * Math.PI * 2;
    const p0 = [cx + Math.cos(a0) * railR, railY, cz + Math.sin(a0) * railR];
    const p1 = [cx + Math.cos(a1) * railR, railY, cz + Math.sin(a1) * railR];
    addTriStrut(b, p0, p1, 0.055, HOSP_PAL.steelLight, 0);
    // Outrigger support from rim to safety rail
    addTriStrut(b, [cx + Math.cos(a0) * radius * 0.96, yDeck - 0.08, cz + Math.sin(a0) * radius * 0.96], p0, 0.048, HOSP_PAL.steelMid, 0);
    // Glowing perimeter beacon light sitting on the rim
    const bx = cx + Math.cos(a0) * (radius * 0.93);
    const bz = cz + Math.sin(a0) * (radius * 0.93);
    addBox(b, bx - 0.16, bx + 0.16, yDeck + 0.02, yDeck + 0.28, bz - 0.16, bz + 0.16, HOSP_PAL.glowBeacon, BUCKET.GLOW);
  }

  // Optional orange-and-white windsock mast near helipad edge.
  if (addWindsock) {
    const wx = cx + radius * 0.98;
    const wz = cz - radius * 0.52;
    addTriStrut(b, [wx, yDeck - 0.1, wz], [wx, yDeck + 1.72, wz], 0.05, HOSP_PAL.heliWhite, 0);
    addTriStrut(b, [wx, yDeck + 1.66, wz], [wx + 0.72, yDeck + 1.56, wz], 0.16, HOSP_PAL.windsockOrange, 0);
    addTriStrut(b, [wx + 0.72, yDeck + 1.56, wz], [wx + 1.32, yDeck + 1.46, wz], 0.11, HOSP_PAL.heliWhite, 0);
  }
}

// Red-accented Korean Emergency Medical Center ambulance drive-through canopy.
function addEmergencyCanopy(b, {
  x0, x1, zWall, zFront, yBase, clearH = 4.5, fasciaH = 1.25,
  crossSize = 1.05, sideCross = true,
} = {}) {
  const yUnder = yBase + clearH;
  const yTop = yUnder + fasciaH;
  const w = x1 - x0;
  const cx = (x0 + x1) * 0.5;

  // Asphalt ambulance driveway apron & safety yellow curb strips.
  addBox(b, x0 - 0.4, x1 + 0.4, yBase, yBase + 0.05, zWall, zFront + 1.4, HOSP_PAL.asphalt, 0);
  addBox(b, x0 - 0.2, x1 + 0.2, yBase + 0.04, yBase + 0.09, zFront + 1.15, zFront + 1.42, HOSP_PAL.curbYellow, 0);

  // Structural dark-steel canopy columns along front edge.
  const colXs = [x0 + 0.55, x1 - 0.55];
  if (w > 9.0) colXs.splice(1, 0, cx);
  for (const px of colXs) {
    addBox(b, px - 0.24, px + 0.24, yBase, yUnder, zFront - 0.75, zFront - 0.27, HOSP_PAL.mullionDark, 0, { top: false });
    // Safety red bumper band on column base
    addBox(b, px - 0.27, px + 0.27, yBase + 0.2, yBase + 0.85, zFront - 0.78, zFront - 0.24, HOSP_PAL.erRed, 0, { top: false });
  }

  // Canopy roof deck: crisp white top cap + bold crimson-red architectural fascia band.
  addBox(b, x0, x1, yUnder, yUnder + fasciaH * 0.58, zWall - 0.15, zFront, HOSP_PAL.erRed, 0);
  addBox(b, x0 - 0.10, x1 + 0.10, yUnder + fasciaH * 0.58, yTop, zWall - 0.15, zFront + 0.08, HOSP_PAL.cladWhite, 0);

  // Prominent glowing red medical cross emblem + illuminated ER fascia light bar on +Z front.
  const crossX = x0 + Math.min(2.3, w * 0.24);
  const crossY = yUnder + fasciaH * 0.48;
  addMedicalCrossEmblem(b, {
    cx: crossX, cy: crossY, cz: zFront,
    face: '+Z', size: crossSize, backing: true, glow: true,
  });
  // Glowing horizontal ER signage bar to the right of the medical cross.
  b.pushQuad(BUCKET.GLOW,
    [crossX + crossSize * 0.95, yUnder + 0.28, zFront + 0.04],
    [x1 - 0.85, yUnder + 0.28, zFront + 0.04],
    [x1 - 0.85, yUnder + fasciaH * 0.54, zFront + 0.04],
    [crossX + crossSize * 0.95, yUnder + fasciaH * 0.54, zFront + 0.04],
    HOSP_PAL.glowLobby
  );

  if (sideCross) {
    addMedicalCrossEmblem(b, {
      cx: x1, cy: crossY, cz: (zWall + zFront) * 0.5,
      face: '+X', size: crossSize * 0.86, backing: true, glow: true,
    });
  }

  // Warm illuminated recessed ceiling light strips under the ambulance canopy.
  const stripZ = (zWall + zFront) * 0.5;
  b.pushQuad(BUCKET.GLOW,
    [x0 + 1.0, yUnder - 0.02, stripZ - 0.45],
    [x1 - 1.0, yUnder - 0.02, stripZ - 0.45],
    [x1 - 1.0, yUnder - 0.02, stripZ + 0.45],
    [x0 + 1.0, yUnder - 0.02, stripZ + 0.45],
    HOSP_PAL.glowLobby, [0, -1, 0]
  );

  // Glazed ER triage vestibule entrance behind the bay with warm night glow.
  const doorW = Math.min(4.8, w * 0.56);
  const dx0 = cx - doorW * 0.5;
  const dx1 = cx + doorW * 0.5;
  addBox(b, dx0 - 0.28, dx1 + 0.28, yBase, yBase + 3.45, zWall - 0.05, zWall + 0.26, HOSP_PAL.mullionDark, 0);
  b.pushQuad(BUCKET.GLOW,
    [dx0, yBase + 0.14, zWall + 0.28],
    [dx1, yBase + 0.14, zWall + 0.28],
    [dx1, yBase + 3.18, zWall + 0.28],
    [dx0, yBase + 3.18, zWall + 0.28],
    HOSP_PAL.glowWarm
  );
  // Central vertical automatic-door mullion frame.
  addBox(b, cx - 0.08, cx + 0.08, yBase + 0.10, yBase + 3.22, zWall + 0.26, zWall + 0.34, HOSP_PAL.mullionDark, 0);
}

// Multi-story architectural hospital block with horizontal cladding bands,
// blue-tinted ribbon windows, subtle vertical mullions, and selective warm night ward glow.
function addHospitalBlock(b, {
  x0, x1, z0, z1, yBot, floors, floorH,
  wallHex = HOSP_PAL.cladWhite,
  ledgeHex = HOSP_PAL.cladLight,
  glassHex = HOSP_PAL.glassBlue,
  accentHex = null,
  bayW = 3.8,
  seed = 101,
  glowRatio = 0.36,
  frontSkip = null, // optional [sx0, sx1, maxFloorIdx] to leave space for an atrium
} = {}) {
  const yTop = yBot + floors * floorH;
  // Core architectural cladding mass.
  addBox(b, x0, x1, yBot, yTop, z0, z1, wallHex, 0);

  const winOff0 = floorH * 0.28;
  const winOff1 = floorH * 0.78;
  const spanX = x1 - x0;
  const spanZ = z1 - z0;
  const nxBays = Math.max(2, Math.round(spanX / bayW));
  const nzBays = Math.max(2, Math.round(spanZ / bayW));

  // Deterministic pseudo-random check for warm night-lit ward windows.
  const isLit = (f, bi, sideCode) => {
    const h = Math.sin((seed + f * 37 + bi * 17 + sideCode * 53) * 12.9898) * 43758.5453;
    return (h - Math.floor(h)) < glowRatio;
  };

  for (let f = 0; f < floors; f++) {
    const fy0 = yBot + f * floorH;
    const wy0 = fy0 + winOff0;
    const wy1 = fy0 + winOff1;

    // Horizontal architectural spandrel ledge projecting slightly on all 4 facades.
    const bandHex = accentHex && f === floors - 1 ? accentHex : ledgeHex;
    addBox(b, x0 - 0.14, x1 + 0.14, fy0, fy0 + 0.22, z0 - 0.14, z1 + 0.14, bandHex, 0, { top: false });

    // Continuous blue-tinted ribbon glass across Front (+Z), Back (-Z), East (+X), West (-X).
    const skipActive = frontSkip && f < frontSkip[2];
    if (!skipActive) {
      b.pushQuad(0, [x0 + 0.4, wy0, z1 + 0.03], [x1 - 0.4, wy0, z1 + 0.03], [x1 - 0.4, wy1, z1 + 0.03], [x0 + 0.4, wy1, z1 + 0.03], glassHex);
    } else {
      if (frontSkip[0] > x0 + 0.8) {
        b.pushQuad(0, [x0 + 0.4, wy0, z1 + 0.03], [frontSkip[0], wy0, z1 + 0.03], [frontSkip[0], wy1, z1 + 0.03], [x0 + 0.4, wy1, z1 + 0.03], glassHex);
      }
      if (frontSkip[1] < x1 - 0.8) {
        b.pushQuad(0, [frontSkip[1], wy0, z1 + 0.03], [x1 - 0.4, wy0, z1 + 0.03], [x1 - 0.4, wy1, z1 + 0.03], [frontSkip[1], wy1, z1 + 0.03], glassHex);
      }
    }
    b.pushQuad(0, [x1 - 0.4, wy0, z0 - 0.03], [x0 + 0.4, wy0, z0 - 0.03], [x0 + 0.4, wy1, z0 - 0.03], [x1 - 0.4, wy1, z0 - 0.03], glassHex);
    b.pushQuad(0, [x1 + 0.03, wy0, z1 - 0.4], [x1 + 0.03, wy0, z0 + 0.4], [x1 + 0.03, wy1, z0 + 0.4], [x1 + 0.03, wy1, z1 - 0.4], glassHex);
    b.pushQuad(0, [x0 - 0.03, wy0, z0 + 0.4], [x0 - 0.03, wy0, z1 - 0.4], [x0 - 0.03, wy1, z1 - 0.4], [x0 - 0.03, wy1, z0 + 0.4], glassHex);

    // Warm night-lit patient ward window bays overlaid cleanly proud of the blue ribbon glass.
    const bwX = (spanX - 0.8) / nxBays;
    for (let i = 0; i < nxBays; i++) {
      const bx0 = x0 + 0.4 + i * bwX + 0.24;
      const bx1 = x0 + 0.4 + (i + 1) * bwX - 0.24;

      const skipFront = skipActive && bx1 > frontSkip[0] && bx0 < frontSkip[1];
      if (!skipFront && isLit(f, i, 1)) {
        b.pushQuad(
          BUCKET.GLOW,
          [bx0, wy0 + 0.06, z1 + 0.06],
          [bx1, wy0 + 0.06, z1 + 0.06],
          [bx1, wy1 - 0.06, z1 + 0.06],
          [bx0, wy1 - 0.06, z1 + 0.06],
          HOSP_PAL.glowWarm
        );
      }

      if (isLit(f, i, 2)) {
        b.pushQuad(
          BUCKET.GLOW,
          [bx1, wy0 + 0.06, z0 - 0.06],
          [bx0, wy0 + 0.06, z0 - 0.06],
          [bx0, wy1 - 0.06, z0 - 0.06],
          [bx1, wy1 - 0.06, z0 - 0.06],
          HOSP_PAL.glowSoft
        );
      }
    }

    const bwZ = (spanZ - 0.8) / nzBays;
    for (let j = 0; j < nzBays; j++) {
      const bz0 = z0 + 0.4 + j * bwZ + 0.24;
      const bz1 = z0 + 0.4 + (j + 1) * bwZ - 0.24;

      if (isLit(f, j, 3)) {
        b.pushQuad(
          BUCKET.GLOW,
          [x1 + 0.06, wy0 + 0.06, bz1],
          [x1 + 0.06, wy0 + 0.06, bz0],
          [x1 + 0.06, wy1 - 0.06, bz0],
          [x1 + 0.06, wy1 - 0.06, bz1],
          HOSP_PAL.glowSoft
        );
      }

      if (isLit(f, j, 4)) {
        b.pushQuad(
          BUCKET.GLOW,
          [x0 - 0.06, wy0 + 0.06, bz0],
          [x0 - 0.06, wy0 + 0.06, bz1],
          [x0 - 0.06, wy1 - 0.06, bz1],
          [x0 - 0.06, wy1 - 0.06, bz0],
          HOSP_PAL.glowSoft
        );
      }
    }
  }

  // Clean rooftop parapet coping rim.
  addBox(b, x0 - 0.18, x1 + 0.18, yTop, yTop + 0.55, z0 - 0.18, z1 + 0.18, accentHex || ledgeHex, 0);
}

// Curved projecting glass entrance atrium for the Regional General Hospital.
function addCurvedGlassAtrium(b, {
  cx = 0, cz = 2.0, yBot = 1.5, yTop = 11.2, rx = 7.2, rz = 5.0, segs = 10,
} = {}) {
  const yMid1 = yBot + (yTop - yBot) * 0.48;
  const yMid2 = yBot + (yTop - yBot) * 0.56;

  // Curved stone base plinth & curved white roof cornice cap.
  const emitArcBand = (y0, y1, rScale, hex, bucket = 0) => {
    const pos = [], norm = [], col = [], idx = [];
    const rgb = hexToLinear(hex);
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI; // 0 (+X) -> PI (-X), curving into +Z
      const ca = Math.cos(a), sa = Math.sin(a);
      const px = cx + ca * rx * rScale;
      const pz = cz + sa * rz * rScale;
      const nLen = Math.hypot(ca / rx, sa / rz) || 1;
      const nx = (ca / rx) / nLen;
      const nz = (sa / rz) / nLen;
      pos.push(px, y0, pz, px, y1, pz);
      norm.push(nx, 0, nz, nx, 0, nz);
      col.push(rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2]);
      if (i < segs) {
        const k = i * 2;
        idx.push(k, k + 1, k + 3, k, k + 3, k + 2);
      }
    }
    b.pushIndexedMesh(bucket, pos, norm, col, idx);
  };

  // Lower double-height glowing lobby glass + mid spandrel + upper blue glass + cornice.
  emitArcBand(yBot, yBot + 0.42, 1.01, HOSP_PAL.stoneDark, 0);
  emitArcBand(yBot + 0.42, yMid1, 0.99, HOSP_PAL.glowLobby, BUCKET.GLOW);
  emitArcBand(yMid1, yMid2, 1.02, HOSP_PAL.cladWhite, 0);
  emitArcBand(yMid2, yTop - 0.55, 0.99, HOSP_PAL.glassBlue, 0);
  emitArcBand(yTop - 0.55, yTop, 1.04, HOSP_PAL.cladWhite, 0);

  // Flat fan roof cap closing the curved atrium cleanly.
  const topCenter = [cx, yTop, cz];
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI;
    const a1 = ((i + 1) / segs) * Math.PI;
    const p0 = [cx + Math.cos(a0) * rx * 1.04, yTop, cz + Math.sin(a0) * rz * 1.04];
    const p1 = [cx + Math.cos(a1) * rx * 1.04, yTop, cz + Math.sin(a1) * rz * 1.04];
    b.pushTri(0, topCenter, p0, p1, HOSP_PAL.cladLight, [0, 1, 0]);
  }

  // Crisp vertical aluminum mullions around the curved facade.
  for (let i = 1; i < segs; i++) {
    const a = (i / segs) * Math.PI;
    const mx = cx + Math.cos(a) * rx * 1.015;
    const mz = cz + Math.sin(a) * rz * 1.015;
    addTriStrut(b, [mx, yBot + 0.35, mz], [mx, yTop - 0.50, mz], 0.085, HOSP_PAL.mullionDark, 0);
  }

  // Sweeping cantilevered front entrance canopy jutting forward from the curved atrium apex.
  const zApex = cz + rz;
  addBox(b, cx - 4.2, cx + 4.2, yBot + 4.15, yBot + 4.65, zApex - 1.2, zApex + 2.8, HOSP_PAL.cladWhite, 0);
  addBox(b, cx - 4.24, cx + 4.24, yBot + 4.02, yBot + 4.18, zApex - 1.2, zApex + 2.84, HOSP_PAL.mullionDark, 0, { top: false });
  b.pushQuad(BUCKET.GLOW,
    [cx - 3.6, yBot + 4.00, zApex + 0.2],
    [cx + 3.6, yBot + 4.00, zApex + 0.2],
    [cx + 3.6, yBot + 4.00, zApex + 2.2],
    [cx - 3.6, yBot + 4.00, zApex + 2.2],
    HOSP_PAL.glowLobby, [0, -1, 0]
  );
  for (const sx of [-3.4, 3.4]) {
    addTriStrut(b, [cx + sx, yBot, zApex + 2.35], [cx + sx, yBot + 4.05, zApex + 2.35], 0.14, HOSP_PAL.steelMid, 0);
  }
}

// Compact hospital healing-garden lamp post or pathway bollard lamp.
function addHospitalLamp(b, { x, z, y, style = 'post', height = 3.4 } = {}) {
  if (style === 'bollard') {
    addBox(b, x - 0.11, x + 0.11, y, y + 0.68, z - 0.11, z + 0.11, HOSP_PAL.mullionDark, 0, { top: false });
    addBox(b, x - 0.10, x + 0.10, y + 0.68, y + 0.90, z - 0.10, z + 0.10, HOSP_PAL.glowWarm, BUCKET.GLOW, { top: false });
    addBox(b, x - 0.13, x + 0.13, y + 0.90, y + 0.98, z - 0.13, z + 0.13, HOSP_PAL.mullionDark, 0);
    return;
  }
  addTriStrut(b, [x, y, z], [x, y + height - 0.32, z], 0.065, HOSP_PAL.mullionDark, 0);
  addBox(b, x - 0.16, x + 0.16, y + height - 0.34, y + height - 0.08, z - 0.16, z + 0.16, HOSP_PAL.glowWarm, BUCKET.GLOW, { top: false });
  addBox(b, x - 0.24, x + 0.24, y + height - 0.08, y + height, z - 0.24, z + 0.24, HOSP_PAL.mullionDark, 0);
}

// Raised granite healing-garden planter bed with lush lawn turf.
function addGardenPlanter(b, { x0, x1, z0, z1, yBase, height = 0.48 } = {}) {
  addBox(b, x0, x1, yBase, yBase + height, z0, z1, HOSP_PAL.stoneMid, 0);
  addBox(b, x0 - 0.08, x1 + 0.08, yBase + height - 0.10, yBase + height + 0.04, z0 - 0.08, z1 + 0.08, HOSP_PAL.stoneLight, 0);
  addBox(b, x0 + 0.24, x1 - 0.24, yBase + height + 0.02, yBase + height + 0.10, z0 + 0.24, z1 - 0.24, HOSP_PAL.turfMid, 0);
}

// Compact lean quantization packing (KHR_mesh_quantization: Int8 normals, Uint8 colors, vertex dedup).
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

// ============================================================================
// Archetype 1: shared-kr-hospital-univ.glb
// Korean Regional University Hospital & Emergency Medical Center
// Target: ~55-85 KB, height ~36.0 m, footprint ~54 m x 34 m, 2 draw calls
// ============================================================================
async function buildHospitalUniv() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.12 },
    emissive: [0.95, 0.78, 0.42],
    seed: 1001,
  });

  // Ground terrace at Y0 = 1.5 m; deep concrete foundation skirt drops to minY = -5.5 m.
  // Top plinth 52.4 x 32.4 + 0.8 batter each side => exact 54.0 m x 34.0 m footprint.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -26.2, x1: 26.2, z0: -16.2, z1: 16.2,
    topY: Y0, skirtDepth: 7.0,
    topHex: HOSP_PAL.concreteTop, sideHex: HOSP_PAL.concreteSkirt, copingHex: HOSP_PAL.concreteCoping,
    batter: 0.8, courses: 2, topSurface: true,
  });

  // Forecourt patient drop-off & ambulance loop driveway along the front (+Z).
  addBox(b, -13.5, 24.8, Y0, Y0 + 0.04, 8.6, 14.8, HOSP_PAL.asphalt, 0);
  // Crisp pedestrian crosswalk stripes linking main entrance to forecourt curb.
  for (let cx = -10.0; cx <= -4.0; cx += 1.5) {
    addBox(b, cx - 0.35, cx + 0.35, Y0 + 0.03, Y0 + 0.06, 9.2, 11.4, HOSP_PAL.laneMark, 0);
  }

  // 3-story outpatient & diagnostic clinical podium (Y0 = 1.5 to 12.3 m, 3 x 3.6 m).
  addHospitalBlock(b, {
    x0: -23.0, x1: 13.5, z0: -12.6, z1: 5.4,
    yBot: Y0, floors: 3, floorH: 3.6,
    wallHex: HOSP_PAL.cladLight, ledgeHex: HOSP_PAL.cladMid, glassHex: HOSP_PAL.glassDeep,
    bayW: 4.8, seed: 1011, glowRatio: 0.40,
    frontSkip: [-12.6, -1.4, 2],
  });

  // East 3-story Trauma & Emergency Wing (Y0 = 1.5 to 11.1 m, 3 x 3.2 m).
  addHospitalBlock(b, {
    x0: 13.5, x1: 23.6, z0: -11.4, z1: 4.6,
    yBot: Y0, floors: 3, floorH: 3.2,
    wallHex: HOSP_PAL.cladWhite, ledgeHex: HOSP_PAL.cladMid, glassHex: HOSP_PAL.glassBlue,
    bayW: 4.4, seed: 1019, glowRatio: 0.42,
    frontSkip: [14.2, 22.8, 1],
  });
  // Rooftop healing garden deck on top of the East ER Wing (y = 11.65 m).
  addBox(b, 14.3, 22.8, 11.62, 11.74, -10.5, 3.6, HOSP_PAL.turfMid, 0);

  // Double-height glass main outpatient lobby atrium projecting at front-center (-12.2..-1.8, z 5.4..7.6).
  addBox(b, -12.4, -1.6, Y0, Y0 + 7.6, 5.2, 7.5, HOSP_PAL.mullionDark, 0);
  b.pushQuad(BUCKET.GLOW, [-11.9, Y0 + 0.16, 7.54], [-2.1, Y0 + 0.16, 7.54], [-2.1, Y0 + 7.05, 7.54], [-11.9, Y0 + 7.05, 7.54], HOSP_PAL.glowLobby);
  b.pushQuad(BUCKET.GLOW, [-12.44, Y0 + 0.16, 5.5], [-12.44, Y0 + 0.16, 7.3], [-12.44, Y0 + 7.05, 7.3], [-12.44, Y0 + 7.05, 5.5], HOSP_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [-1.56, Y0 + 0.16, 7.3], [-1.56, Y0 + 0.16, 5.5], [-1.56, Y0 + 7.05, 5.5], [-1.56, Y0 + 7.05, 7.3], HOSP_PAL.glowWarm);
  // Crisp vertical atrium glass mullions + stone cornice.
  for (const mx of [-9.6, -7.0, -4.4]) {
    addBox(b, mx - 0.10, mx + 0.10, Y0 + 0.10, Y0 + 7.20, 7.46, 7.62, HOSP_PAL.mullionDark, 0);
  }
  addBox(b, -12.6, -1.4, Y0 + 7.25, Y0 + 7.75, 5.1, 7.7, HOSP_PAL.cladWhite, 0);

  // Cantilevered main entrance patient drop-off canopy (-13.2..-0.8, z 7.5..11.2).
  addBox(b, -13.2, -0.8, Y0 + 4.35, Y0 + 4.95, 7.4, 11.2, HOSP_PAL.cladWhite, 0);
  addBox(b, -13.25, -0.75, Y0 + 4.20, Y0 + 4.38, 7.4, 11.24, HOSP_PAL.steelMid, 0, { top: false });
  b.pushQuad(BUCKET.GLOW, [-12.4, Y0 + 4.18, 8.2], [-1.6, Y0 + 4.18, 8.2], [-1.6, Y0 + 4.18, 10.6], [-12.4, Y0 + 4.18, 10.6], HOSP_PAL.glowLobby, [0, -1, 0]);
  for (const px of [-12.2, -7.0, -1.8]) {
    addBox(b, px - 0.22, px + 0.22, Y0, Y0 + 4.22, 10.5, 10.94, HOSP_PAL.steelMid, 0, { top: false });
  }

  // Iconic 6-story Inpatient Ward Tower rising above the 3-story podium (y = 12.3 to 32.1 m, 6 x 3.3 m).
  addHospitalBlock(b, {
    x0: -21.2, x1: 11.8, z0: -11.8, z1: 1.8,
    yBot: 12.3, floors: 6, floorH: 3.3,
    wallHex: HOSP_PAL.cladWhite, ledgeHex: HOSP_PAL.cladLight, glassHex: HOSP_PAL.glassBlue,
    bayW: 4.8, seed: 1031, glowRatio: 0.34,
  });

  // Architectural vertical blue-glass elevator core feature blades framing the main ward tower.
  for (const [fx0, fx1] of [[-17.6, -15.4], [5.8, 8.0]]) {
    addBox(b, fx0, fx1, 12.3, 32.8, 1.75, 2.28, HOSP_PAL.mullionDark, 0);
    b.pushQuad(BUCKET.GLOW, [fx0 + 0.22, 13.0, 2.31], [fx1 - 0.22, 13.0, 2.31], [fx1 - 0.22, 31.6, 2.31], [fx0 + 0.22, 31.6, 2.31], HOSP_PAL.glowSoft);
    // Horizontal crossbars along the glowing vertical stair/elevator glass shaft
    for (let sy = 15.6; sy <= 29.0; sy += 3.3) {
      addBox(b, fx0 - 0.04, fx1 + 0.04, sy - 0.14, sy + 0.14, 2.24, 2.36, HOSP_PAL.cladWhite, 0);
    }
  }

  // Rooftop mechanical & elevator penthouse on the west half of the main tower (y = 32.65 to 35.55 m).
  const yTowerRoof = 32.65;
  addBox(b, -19.4, -8.2, yTowerRoof, 35.45, -10.6, -3.6, HOSP_PAL.cladMid, 0);
  addBox(b, -19.6, -8.0, 35.45, 35.70, -10.8, -3.4, HOSP_PAL.mullionDark, 0);
  // Subtle rooftop mechanical louver panels on penthouse front (+Z).
  addBox(b, -18.2, -9.4, 33.2, 35.0, -3.62, -3.50, HOSP_PAL.steelMid, 0);
  // Twin rooftop aviation warning beacons hitting exact maxY = 36.00 m.
  for (const ax of [-18.6, -9.0]) {
    addTriStrut(b, [ax, 35.65, -4.0], [ax, 35.86, -4.0], 0.06, HOSP_PAL.steelLight, 0);
    addBox(b, ax - 0.12, ax + 0.12, 35.84, 36.00, -4.12, -3.88, HOSP_PAL.erGlowRed, BUCKET.GLOW);
  }
  // Prominent illuminated hospital crown sign accent band facing front (+Z) at tower parapet.
  addMedicalCrossEmblem(b, {
    cx: -19.2, cy: 31.1, cz: 1.84, face: '+Z', size: 1.55, backing: true, glow: true,
  });

  // Elevated rooftop yellow-and-white H Doctor-Heli Helipad Deck on the east-center tower roof!
  addHelipadDeck(b, {
    cx: 2.2, cz: -5.2, yRoof: yTowerRoof, yDeck: 34.15, radius: 5.8,
    elevated: true, addWindsock: true,
  });

  // Prominent red-accented Regional Emergency Medical Center ambulance canopy (+X, +Z).
  addEmergencyCanopy(b, {
    x0: 13.0, x1: 24.4, zWall: 4.6, zFront: 12.2,
    yBase: Y0, clearH: 4.6, fasciaH: 1.35, crossSize: 1.15, sideCross: true,
  });

  // Landscaped healing garden court on the west-front terrace (-24.6..-14.2, z 6.2..14.8).
  addGardenPlanter(b, { x0: -24.4, x1: -15.2, z0: 6.4, z1: 10.6, yBase: Y0, height: 0.48 });
  addGardenPlanter(b, { x0: -24.4, x1: -15.2, z0: 12.0, z1: 14.8, yBase: Y0, height: 0.44 });
  // Low manicured hedge rows in the front garden planter.
  addBox(b, -23.6, -16.0, Y0 + 0.50, Y0 + 1.05, 12.7, 14.1, HOSP_PAL.turfSun, 0);
  // Healing garden benches facing the walkway between planters.
  addParkBench(b, { x: -21.4, z: 11.2, y: Y0, ry: 0, length: 2.0 });
  addParkBench(b, { x: -17.6, z: 11.2, y: Y0, ry: 0, length: 2.0 });

  // Warm courtyard lamp posts & pathway bollards.
  addHospitalLamp(b, { x: -24.0, z: 11.3, y: Y0, style: 'post', height: 3.5 });
  addHospitalLamp(b, { x: -14.6, z: 11.3, y: Y0, style: 'post', height: 3.5 });
  addHospitalLamp(b, { x: -12.6, z: 13.6, y: Y0, style: 'bollard' });
  addHospitalLamp(b, { x: -1.4, z: 13.6, y: Y0, style: 'bollard' });
  addHospitalLamp(b, { x: 11.8, z: 13.6, y: Y0, style: 'bollard' });

  // Landscaped healing garden trees (zelkova + Korean pine, lean 'low' detail).
  addZelkovaTree(b, { x: -22.0, z: 8.4, y: Y0 + 0.54, scale: 0.96, seed: 1041, detail: 'low' });
  addKoreanPine(b, { x: -17.2, z: 8.5, y: Y0 + 0.54, scale: 0.92, leanX: 0.35, leanZ: 0.25, seed: 1042, detail: 'low' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/shared-kr-hospital-univ.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'kr_hosp_univ', outPath });
  if (stats.bytes > 84 * 1024) {
    stats.bytes = await packLeanGlb(outPath);
  }
  return {
    variant: 'univ',
    id: 'shared-kr-hospital-univ',
    glb: 'models/heroes/shared-kr-hospital-univ.glb',
    nameKo: '한국 권역 대학병원 및 응급의료센터',
    nameEn: 'Korean Regional University Hospital and Emergency Medical Center Archetype',
    repOrigin: [129.0189, 35.1008],
    stats,
    baseColl: [
      [-23.2, 23.8, -12.8, 5.6, round2(stats.maxY)],
      [-12.6, -1.4, 5.4, 7.6, 12.6],
    ],
    notes: 'Original reusable procedural GLB archetype of a flagship Korean regional university hospital and regional emergency medical center, generated by scripts/gen-reusable-kr-hospitals.mjs. Features a 7.0 m deep concrete terrace skirt down to -5.5 m, 3-story outpatient clinical podium with double-height glowing glass atrium and cantilevered drop-off canopy, 6-story stepped inpatient ward tower (36.0 m total height) in crisp white and light-grey cladding with blue-tinted ribbon windows and warm evening ward lighting, elevated rooftop yellow-and-white H doctor-heli helipad deck with perimeter beacon lights and windsock, prominent crimson-accented Emergency Center ambulance drive-through canopy with glowing red medical cross emblems, and a landscaped healing garden court with raised planters, benches, lamps, and trees. Shared across 18 regional hospital placements in scripts/regional-landmarks/reusable/hospitals.json (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// Archetype 2: shared-kr-hospital-regional.glb
// Korean Regional General Hospital (Mid-Rise Curved Glass Atrium & Helipad)
// Target: ~55-85 KB, height ~24.0 m, footprint ~46 m x 30 m, 2 draw calls
// ============================================================================
async function buildHospitalRegional() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.10 },
    emissive: [0.95, 0.78, 0.42],
    seed: 1101,
  });

  // Ground terrace at Y0 = 1.5 m; deep stone podium skirt drops to minY = -5.5 m.
  // Top plinth 44.4 x 28.4 + 0.8 batter each side => exact 46.0 m x 30.0 m footprint.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -22.2, x1: 22.2, z0: -14.2, z1: 14.2,
    topY: Y0, skirtDepth: 7.0,
    topHex: '#d4d3ce', sideHex: HOSP_PAL.stoneDark, copingHex: HOSP_PAL.stoneLight,
    batter: 0.8, courses: 2, topSurface: true,
  });

  // Front drop-off and ambulance approach driveway apron (+Z).
  addBox(b, -10.5, 20.8, Y0, Y0 + 0.04, 7.6, 13.0, HOSP_PAL.asphalt, 0);
  for (let cx = -5.0; cx <= 1.0; cx += 1.5) {
    addBox(b, cx - 0.34, cx + 0.34, Y0 + 0.03, Y0 + 0.06, 9.8, 12.0, HOSP_PAL.laneMark, 0);
  }

  // Main 6-story regional general hospital slab (Y0 = 1.5 to 20.7 m, 6 x 3.2 m).
  addHospitalBlock(b, {
    x0: -19.2, x1: 15.2, z0: -11.4, z1: 2.0,
    yBot: Y0, floors: 6, floorH: 3.2,
    wallHex: HOSP_PAL.cladWarm, ledgeHex: HOSP_PAL.cladLight, glassHex: HOSP_PAL.glassBlue,
    bayW: 4.0, seed: 1117, glowRatio: 0.36,
    frontSkip: [-9.4, 5.4, 3],
  });

  // East 3-story ER & Diagnostic Wing (Y0 = 1.5 to 11.1 m, 3 x 3.2 m).
  addHospitalBlock(b, {
    x0: 11.8, x1: 19.6, z0: -10.2, z1: 3.6,
    yBot: Y0, floors: 3, floorH: 3.2,
    wallHex: HOSP_PAL.cladWhite, ledgeHex: HOSP_PAL.cladMid, glassHex: HOSP_PAL.glassDeep,
    bayW: 3.8, seed: 1123, glowRatio: 0.42,
    frontSkip: [12.0, 19.4, 1],
  });
  // Green rooftop garden on the East Wing.
  addBox(b, 12.6, 18.8, 11.62, 11.74, -9.4, 2.8, HOSP_PAL.turfMid, 0);

  // Signature curved glass atrium entrance projecting forward at center (cx = -2.0, cz = 2.0).
  addCurvedGlassAtrium(b, {
    cx: -2.0, cz: 2.0, yBot: Y0, yTop: 11.2, rx: 7.2, rz: 5.2, segs: 10,
  });

  // Prominent rooftop medical cross emblem facing front (+Z) near the upper left parapet.
  addMedicalCrossEmblem(b, {
    cx: -16.8, cy: 19.3, cz: 2.04, face: '+Z', size: 1.35, backing: true, glow: true,
  });

  // Covered ambulance bay canopy on the east-front flank (x = 10.6..20.4, z = 3.6..10.6).
  addEmergencyCanopy(b, {
    x0: 10.6, x1: 20.4, zWall: 3.6, zFront: 10.6,
    yBase: Y0, clearH: 4.4, fasciaH: 1.25, crossSize: 1.05, sideCross: true,
  });

  // Rooftop elevator/mechanical penthouse (west side) + beacon reaching exact maxY = 24.00 m.
  const yMainRoof = 21.25;
  addBox(b, -17.2, -7.8, yMainRoof, 23.55, -10.0, -4.4, HOSP_PAL.cladMid, 0);
  addBox(b, -17.4, -7.6, 23.55, 23.76, -10.2, -4.2, HOSP_PAL.mullionDark, 0);
  addBox(b, -16.2, -8.8, 21.7, 23.2, -4.42, -4.30, HOSP_PAL.steelMid, 0);
  for (const ax of [-16.6, -8.4]) {
    addTriStrut(b, [ax, 23.72, -4.7], [ax, 23.88, -4.7], 0.055, HOSP_PAL.steelLight, 0);
    addBox(b, ax - 0.11, ax + 0.11, 23.86, 24.00, -4.81, -4.59, HOSP_PAL.erGlowRed, BUCKET.GLOW);
  }

  // Rooftop circular/12-sided helipad pad on the east-center main roof deck!
  addHelipadDeck(b, {
    cx: 4.6, cz: -4.8, yRoof: yMainRoof, yDeck: 21.85, radius: 5.2,
    elevated: false, addWindsock: true,
  });

  // Shaded west courtyard plaza with raised stone planters, benches, lamps, and trees.
  addGardenPlanter(b, { x0: -20.8, x1: -11.4, z0: 4.6, z1: 8.6, yBase: Y0, height: 0.46 });
  addGardenPlanter(b, { x0: -20.8, x1: -11.4, z0: 10.2, z1: 12.8, yBase: Y0, height: 0.42 });
  addParkBench(b, { x: -18.2, z: 9.4, y: Y0, ry: 0, length: 2.0 });
  addParkBench(b, { x: -14.2, z: 9.4, y: Y0, ry: 0, length: 2.0 });

  addHospitalLamp(b, { x: -20.4, z: 9.4, y: Y0, style: 'post', height: 3.4 });
  addHospitalLamp(b, { x: -11.2, z: 9.4, y: Y0, style: 'post', height: 3.4 });
  addHospitalLamp(b, { x: -8.6, z: 12.2, y: Y0, style: 'bollard' });
  addHospitalLamp(b, { x: 4.6, z: 12.2, y: Y0, style: 'bollard' });

  addZelkovaTree(b, { x: -18.6, z: 6.6, y: Y0 + 0.52, scale: 0.88, seed: 1151, detail: 'low' });
  addKoreanPine(b, { x: -13.8, z: 6.6, y: Y0 + 0.52, scale: 0.86, leanX: 0.35, leanZ: 0.25, seed: 1152, detail: 'low' });
  addZelkovaTree(b, { x: -17.6, z: 11.5, y: Y0 + 0.48, scale: 0.78, seed: 1153, detail: 'low' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/shared-kr-hospital-regional.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'kr_hosp_reg', outPath });
  if (stats.bytes > 84 * 1024) {
    stats.bytes = await packLeanGlb(outPath);
  }
  return {
    variant: 'regional',
    id: 'shared-kr-hospital-regional',
    glb: 'models/heroes/shared-kr-hospital-regional.glb',
    nameKo: '한국 지방 권역종합병원',
    nameEn: 'Korean Regional General Hospital Archetype',
    repOrigin: [127.7448, 37.8752],
    stats,
    baseColl: [
      [-19.4, 19.8, -11.6, 3.8, round2(stats.maxY)],
      [-9.4, 5.4, 2.0, 7.4, 11.8],
    ],
    notes: 'Original reusable procedural GLB archetype of a modern mid-rise Korean regional general hospital, generated by scripts/gen-reusable-kr-hospitals.mjs. Features a 7.0 m deep stone podium skirt down to -5.5 m, 6-story warm stone and blue-tinted ribbon-glass clinical building (24.0 m total height) with glowing evening ward windows, prominent curved glass entrance atrium with cantilevered drop-off canopy, covered ambulance bay canopy with crimson fascia and glowing red medical cross emblem, rooftop circular H helipad deck with perimeter beacon lights and windsock, and shaded courtyard planters, benches, lamps, and trees. Shared across regional general hospital placements in scripts/regional-landmarks/reusable/hospitals.json (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// Archetype 3: shared-kr-hospital-medical.glb
// Korean Regional Public Medical Center (지방 공공의료원)
// Target: ~50-80 KB, height ~16.5 m, footprint ~38 m x 26 m, 2 draw calls
// ============================================================================
async function buildHospitalMedical() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.66, metal: 0.08 },
    emissive: [0.95, 0.78, 0.42],
    seed: 1201,
  });

  // Ground terrace at Y0 = 1.5 m; deep concrete base skirt drops to minY = -5.5 m.
  // Top plinth 36.4 x 24.4 + 0.8 batter each side => exact 38.0 m x 26.0 m footprint.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -18.2, x1: 18.2, z0: -12.2, z1: 12.2,
    topY: Y0, skirtDepth: 7.0,
    topHex: '#d7d5ce', sideHex: HOSP_PAL.concreteSkirt, copingHex: HOSP_PAL.concreteCoping,
    batter: 0.8, courses: 2, topSurface: true,
  });

  // Front drop-off driveway & ER apron along +Z.
  addBox(b, -8.5, 16.8, Y0, Y0 + 0.04, 6.4, 11.2, HOSP_PAL.asphalt, 0);
  for (let cx = -4.2; cx <= 1.8; cx += 1.5) {
    addBox(b, cx - 0.32, cx + 0.32, Y0 + 0.03, Y0 + 0.06, 7.2, 9.2, HOSP_PAL.laneMark, 0);
  }

  // Main 4-story warm ivory-and-teal regional public medical center (Y0 = 1.5 to 13.9 m, 4 x 3.1 m).
  addHospitalBlock(b, {
    x0: -15.6, x1: 15.6, z0: -9.6, z1: 2.2,
    yBot: Y0, floors: 4, floorH: 3.1,
    wallHex: HOSP_PAL.cladWarm, ledgeHex: HOSP_PAL.cladWarmMid, glassHex: HOSP_PAL.glassBlue,
    accentHex: HOSP_PAL.tealMain,
    bayW: 3.9, seed: 1217, glowRatio: 0.38,
    frontSkip: [-6.6, 4.6, 2],
  });

  // Signature vertical teal-accented stair-core glass tower framing the west flank (-15.6..-11.8).
  addBox(b, -15.65, -11.8, Y0, 14.8, 1.8, 2.7, HOSP_PAL.tealDark, 0);
  b.pushQuad(BUCKET.GLOW, [-14.9, Y0 + 0.5, 2.74], [-12.5, Y0 + 0.5, 2.74], [-12.5, 13.8, 2.74], [-14.9, 13.8, 2.74], HOSP_PAL.glowSoft);
  for (let sy = Y0 + 3.1; sy <= 11.5; sy += 3.1) {
    addBox(b, -15.7, -11.75, sy - 0.14, sy + 0.14, 2.66, 2.80, HOSP_PAL.cladWarm, 0);
  }
  // Vertical teal architectural accent fin flanking the east ER facade.
  addBox(b, 14.4, 15.7, Y0, 14.8, 2.15, 2.65, HOSP_PAL.tealMain, 0);

  // Double-height glass outpatient lobby projecting at center-front (-6.4..4.4, z 2.2..4.4, y = 1.5..8.0 m).
  addBox(b, -6.5, 4.5, Y0, Y0 + 6.4, 2.0, 4.35, HOSP_PAL.mullionDark, 0);
  b.pushQuad(BUCKET.GLOW, [-6.0, Y0 + 0.14, 4.39], [4.0, Y0 + 0.14, 4.39], [4.0, Y0 + 5.85, 4.39], [-6.0, Y0 + 5.85, 4.39], HOSP_PAL.glowLobby);
  b.pushQuad(BUCKET.GLOW, [-6.54, Y0 + 0.14, 2.4], [-6.54, Y0 + 0.14, 4.1], [-6.54, Y0 + 5.85, 4.1], [-6.54, Y0 + 5.85, 2.4], HOSP_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [4.54, Y0 + 0.14, 4.1], [4.54, Y0 + 0.14, 2.4], [4.54, Y0 + 5.85, 2.4], [4.54, Y0 + 5.85, 4.1], HOSP_PAL.glowWarm);
  for (const mx of [-3.5, -1.0, 1.5]) {
    addBox(b, mx - 0.09, mx + 0.09, Y0 + 0.10, Y0 + 6.00, 4.32, 4.46, HOSP_PAL.mullionDark, 0);
  }
  // Warm wood-tone soffit & crisp teal-accented outpatient lobby parapet.
  addBox(b, -6.7, 4.7, Y0 + 6.00, Y0 + 6.55, 2.0, 4.55, HOSP_PAL.tealMain, 0);

  // Covered outpatient drop-off awning in front of main lobby (-6.8..4.8, z 4.35..8.0).
  addBox(b, -6.8, 4.8, Y0 + 3.75, Y0 + 4.30, 4.3, 8.0, HOSP_PAL.cladWarm, 0);
  addBox(b, -6.84, 4.84, Y0 + 4.12, Y0 + 4.34, 4.3, 8.04, HOSP_PAL.tealLight, 0, { top: false });
  addBox(b, -6.6, 4.6, Y0 + 3.68, Y0 + 3.76, 4.4, 7.8, HOSP_PAL.woodAccent, 0, { top: false });
  b.pushQuad(BUCKET.GLOW, [-6.0, Y0 + 3.66, 5.2], [4.0, Y0 + 3.66, 5.2], [4.0, Y0 + 3.66, 7.2], [-6.0, Y0 + 3.66, 7.2], HOSP_PAL.glowLobby, [0, -1, 0]);
  for (const px of [-6.0, -1.0, 4.0]) {
    addBox(b, px - 0.18, px + 0.18, Y0, Y0 + 3.70, 7.42, 7.78, HOSP_PAL.mullionDark, 0, { top: false });
  }

  // Red-accented ER entrance & ambulance awning on the east flank (x = 5.6..15.4, z = 2.2..8.6).
  addEmergencyCanopy(b, {
    x0: 5.6, x1: 15.4, zWall: 2.2, zFront: 8.6,
    yBase: Y0, clearH: 4.1, fasciaH: 1.15, crossSize: 0.96, sideCross: true,
  });

  // Recessed rooftop mechanical/elevator penthouse + teal louver screen + beacon reaching exact maxY = 16.50 m.
  const yRoof = 14.45;
  addBox(b, -9.4, 6.8, yRoof, 16.05, -8.0, -2.2, HOSP_PAL.cladWarmMid, 0);
  addBox(b, -9.6, 7.0, 16.05, 16.25, -8.2, -2.0, HOSP_PAL.tealDark, 0);
  addBox(b, -8.4, 5.8, 14.75, 15.85, -2.22, -2.10, HOSP_PAL.steelMid, 0);
  for (const ax of [-8.8, 6.2]) {
    addTriStrut(b, [ax, 16.20, -2.5], [ax, 16.38, -2.5], 0.05, HOSP_PAL.steelLight, 0);
    addBox(b, ax - 0.10, ax + 0.10, 16.36, 16.50, -2.60, -2.40, HOSP_PAL.erGlowRed, BUCKET.GLOW);
  }

  // Garden plaza planters, benches, warm lamps, and trees on the west-front plaza (-16.8..-8.4).
  addGardenPlanter(b, { x0: -16.8, x1: -9.2, z0: 4.0, z1: 7.4, yBase: Y0, height: 0.44 });
  addGardenPlanter(b, { x0: -16.8, x1: -9.2, z0: 9.0, z1: 11.2, yBase: Y0, height: 0.40 });
  addParkBench(b, { x: -14.8, z: 8.2, y: Y0, ry: 0, length: 1.9 });
  addParkBench(b, { x: -11.2, z: 8.2, y: Y0, ry: 0, length: 1.9 });

  addHospitalLamp(b, { x: -16.4, z: 8.2, y: Y0, style: 'post', height: 3.3 });
  addHospitalLamp(b, { x: -8.8, z: 8.2, y: Y0, style: 'post', height: 3.3 });
  addHospitalLamp(b, { x: -6.4, z: 10.6, y: Y0, style: 'bollard' });
  addHospitalLamp(b, { x: 4.4, z: 10.6, y: Y0, style: 'bollard' });

  addZelkovaTree(b, { x: -14.8, z: 5.7, y: Y0 + 0.50, scale: 0.84, seed: 1251, detail: 'low' });
  addGinkgoTree(b, { x: -11.2, z: 5.7, y: Y0 + 0.50, scale: 0.82, autumn: false, seed: 1252, detail: 'low' });
  addZelkovaTree(b, { x: -13.4, z: 10.1, y: Y0 + 0.46, scale: 0.74, seed: 1253, detail: 'low' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/shared-kr-hospital-medical.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'kr_hosp_med', outPath });
  if (stats.bytes > 78 * 1024) {
    stats.bytes = await packLeanGlb(outPath);
  }
  return {
    variant: 'medical',
    id: 'shared-kr-hospital-medical',
    glb: 'models/heroes/shared-kr-hospital-medical.glb',
    nameKo: '한국 지방 공공의료원',
    nameEn: 'Korean Regional Public Medical Center Archetype',
    repOrigin: [128.6989, 36.5648],
    stats,
    baseColl: [
      [-15.8, 15.8, -9.8, 2.4, round2(stats.maxY)],
      [-6.6, 4.6, 2.2, 4.5, 8.2],
    ],
    notes: 'Original reusable procedural GLB archetype of a clean Korean regional public medical center (Jibang Uiryowon), generated by scripts/gen-reusable-kr-hospitals.mjs. Features a 7.0 m deep concrete base skirt down to -5.5 m, 4-story warm ivory-and-teal facade (16.5 m total height) with illuminated vertical stair-core glass shaft and warm evening ward windows, double-height glass outpatient lobby with wood-soffit drop-off awning, crimson-accented ER entrance awning with glowing red medical cross emblem, rooftop mechanical screen with warning beacons, and a front garden plaza with planters, benches, lamps, and trees. Shared across regional public medical center placements in scripts/regional-landmarks/reusable/hospitals.json (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// 18 Major Regional Korean University Hospitals & Emergency Medical Centers
// (Strictly OUTSIDE Seoul 25-gu chunks; auto-checked >= 250 m clearance)
// ============================================================================
const HOSPITAL_SITES = [
  {
    id: 'hospital-pusan-univ',
    name: '부산대학교병원',
    enName: 'Pusan National University Hospital',
    variant: 'univ',
    gu: '부산 서구',
    enGu: 'Seo-gu, Busan',
    lat: 35.1008,
    lon: 129.0189,
    ry: 0.18,
    scale: 1.04,
  },
  {
    id: 'hospital-yangsan-pnu',
    name: '양산부산대학교병원',
    enName: 'Pusan National University Yangsan Hospital',
    variant: 'univ',
    gu: '경남 양산시',
    enGu: 'Yangsan, Gyeongnam',
    lat: 35.3282,
    lon: 129.0056,
    ry: -0.42,
    scale: 1.05,
  },
  {
    id: 'hospital-knu-daegu',
    name: '경북대학교병원',
    enName: 'Kyungpook National University Hospital, Daegu',
    variant: 'univ',
    gu: '대구 중구',
    enGu: 'Jung-gu, Daegu',
    lat: 35.8663,
    lon: 128.6042,
    ry: 1.52,
    scale: 1.04,
  },
  {
    id: 'hospital-inha-incheon',
    name: '인하대병원',
    enName: 'Inha University Hospital',
    variant: 'univ',
    gu: '인천 중구',
    enGu: 'Jung-gu, Incheon',
    lat: 37.4586,
    lon: 126.6319,
    ry: -0.65,
    scale: 1.02,
  },
  {
    id: 'hospital-gil-incheon',
    name: '가천대 길병원',
    enName: 'Gachon University Gil Medical Center',
    variant: 'univ',
    gu: '인천 남동구',
    enGu: 'Namdong-gu, Incheon',
    lat: 37.4521,
    lon: 126.7093,
    ry: 0.12,
    scale: 1.05,
  },
  {
    id: 'hospital-cnuh-daejeon',
    name: '충남대학교병원',
    enName: 'Chungnam National University Hospital',
    variant: 'univ',
    gu: '대전 중구',
    enGu: 'Jung-gu, Daejeon',
    lat: 36.3169,
    lon: 127.4152,
    ry: -1.15,
    scale: 1.04,
  },
  {
    id: 'hospital-ulsan-univ',
    name: '울산대학교병원',
    enName: 'Ulsan University Hospital',
    variant: 'univ',
    gu: '울산 동구',
    enGu: 'Dong-gu, Ulsan',
    lat: 35.5204,
    lon: 129.4288,
    ry: 2.05,
    scale: 1.02,
  },
  {
    id: 'hospital-ajou-suwon',
    name: '아주대학교병원',
    enName: 'Ajou University Hospital',
    variant: 'univ',
    gu: '경기 수원시',
    enGu: 'Suwon, Gyeonggi',
    lat: 37.2793,
    lon: 127.0475,
    ry: -0.28,
    scale: 1.06,
  },
  {
    id: 'hospital-snubh-bundang',
    name: '분당서울대학교병원',
    enName: 'Seoul National University Bundang Hospital',
    variant: 'univ',
    gu: '경기 성남시',
    enGu: 'Seongnam, Gyeonggi',
    lat: 37.3519,
    lon: 127.1232,
    ry: 1.10,
    scale: 1.06,
  },
  {
    id: 'hospital-kangwon-univ',
    name: '강원대학교병원',
    enName: 'Kangwon National University Hospital',
    variant: 'regional',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.8752,
    lon: 127.7448,
    ry: -0.88,
    scale: 1.00,
  },
  {
    id: 'hospital-wonju-severance',
    name: '원주세브란스기독병원',
    enName: 'Wonju Severance Christian Hospital',
    variant: 'regional',
    gu: '강원 원주시',
    enGu: 'Wonju, Gangwon',
    lat: 37.3489,
    lon: 127.9457,
    ry: 0.45,
    scale: 1.02,
  },
  {
    id: 'hospital-cbnuh-cheongju',
    name: '충북대학교병원',
    enName: 'Chungbuk National University Hospital',
    variant: 'regional',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.6242,
    lon: 127.4614,
    ry: 1.65,
    scale: 1.02,
  },
  {
    id: 'hospital-dankook-cheonan',
    name: '단국대학교병원',
    enName: 'Dankook University Hospital',
    variant: 'regional',
    gu: '충남 천안시',
    enGu: 'Cheonan, Chungnam',
    lat: 36.8414,
    lon: 127.1725,
    ry: -1.40,
    scale: 1.04,
  },
  {
    id: 'hospital-gnuh-jinju',
    name: '경상국립대학교병원',
    enName: 'Gyeongsang National University Hospital',
    variant: 'regional',
    gu: '경남 진주시',
    enGu: 'Jinju, Gyeongnam',
    lat: 35.1763,
    lon: 128.0956,
    ry: 0.92,
    scale: 1.00,
  },
  {
    id: 'hospital-andong-trauma',
    name: '안동권역응급의료센터',
    enName: 'Andong Regional Emergency Medical Center',
    variant: 'medical',
    gu: '경북 안동시',
    enGu: 'Andong, Gyeongbuk',
    lat: 36.5648,
    lon: 128.6989,
    ry: -2.10,
    scale: 1.04,
  },
];

function scaleColl(baseColl, scale) {
  return baseColl.map(([x0, x1, z0, z1, h]) => [
    round2(x0 * scale),
    round2(x1 * scale),
    round2(z0 * scale),
    round2(z1 * scale),
    round2(h * scale),
  ]);
}

// Auto-check >= MIN_CLEARANCE_M against external heroLandmarks and sibling placements;
// nudge gently onto the adjacent hospital complex if needed.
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
  // Step 1: Build the 3 reusable Korean hospital GLB archetypes.
  const built = [
    await buildHospitalUniv(),
    await buildHospitalRegional(),
    await buildHospitalMedical(),
  ];
  const byVariant = Object.fromEntries(built.map(a => [a.variant, a]));

  // Step 2: Write the 3 CC-BY-SA-4.0 asset manifests in contributions/assets/.
  for (const a of built) {
    const manifestPath = path.join(REPO_ROOT, 'contributions/assets', `${a.id}.json`);
    const manifestDoc = {
      id: a.id,
      kind: 'landmark',
      name: `${a.nameEn} (${a.nameKo})`,
      files: [a.glb],
      license: 'CC-BY-SA-4.0',
      attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
      author: 'yj-yu',
      ownWork: true,
      noBrands: true,
      aiAssisted: true,
      origin: a.repOrigin,
      notes: a.notes,
    };
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(manifestPath, JSON.stringify(manifestDoc, null, 2) + '\n', 'utf8');
    console.log(
      `[HOSPITAL-GLB] ${a.id}: tris=${a.stats.triangles}, bytes=${a.stats.bytes} (${(a.stats.bytes / 1024).toFixed(1)} KB), `
      + `draws=${a.stats.drawCalls}, minY=${round2(a.stats.minY)}, maxY=${round2(a.stats.maxY)}, `
      + `span=${round2(a.stats.spanX)}x${round2(a.stats.spanZ)}m`
    );
  }

  // Step 3: Validate uniqueness and >= 250 m clearance against world-static.json heroLandmarks
  // (excluding own hospital IDs so the generator script remains strictly idempotent).
  const ws = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/world-static.json'), 'utf8'));
  const enJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/i18n/en.json'), 'utf8'));
  const ownIds = new Set(HOSPITAL_SITES.map(s => s.id));
  const ownNames = new Set(HOSPITAL_SITES.map(s => s.name));
  const externalHeroes = (ws.heroLandmarks || []).filter(h => !ownIds.has(h.id));
  const externalNames = new Set(externalHeroes.map(h => h.name));
  const externalEnNames = new Set(Object.entries(enJson).filter(([k]) => !ownNames.has(k)).map(([, v]) => v));

  const O = getManifestOrigin(REPO_ROOT);
  const distM = (lat1, lon1, lat2, lon2) => Math.hypot((lon1 - lon2) * O.kx, (lat2 - lat1) * O.kz);

  const resolvedSites = [];
  const seenIds = new Set();
  const seenNames = new Set();
  const seenEnNames = new Set();

  for (const s of HOSPITAL_SITES) {
    if (seenIds.has(s.id)) throw new Error(`Duplicate hospital id: ${s.id}`);
    if (seenNames.has(s.name) || externalNames.has(s.name)) {
      throw new Error(`Duplicate hospital Korean name: ${s.name}`);
    }
    if (seenEnNames.has(s.enName) || externalEnNames.has(s.enName)) {
      throw new Error(`Duplicate hospital English name: ${s.enName}`);
    }
    if (Object.prototype.hasOwnProperty.call(enJson, s.gu) && enJson[s.gu] !== s.enGu) {
      throw new Error(`${s.id}: enGu "${s.enGu}" conflicts with existing en.json "${enJson[s.gu]}" for "${s.gu}"`);
    }
    seenIds.add(s.id);
    seenNames.add(s.name);
    seenEnNames.add(s.enName);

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

  // Step 4: Sample real Terrarium DEM elevation for all 18 regional hospital placements.
  const siteXZ = resolvedSites.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));
  const demVals = sampleDemPoints(siteXZ, DEM_CACHE_DIR);
  const combinedI18n = {};
  const landmarks = [];
  const siteSummary = [];

  for (let i = 0; i < resolvedSites.length; i++) {
    const s = resolvedSites[i];
    const arch = byVariant[s.variant];
    if (!arch) throw new Error(`Unknown variant "${s.variant}" for ${s.id}`);
    const demY = demVals[i];
    if (!Number.isFinite(demY)) {
      throw new Error(`Failed to sample Terrarium DEM elevation for ${s.id} (${s.lat}, ${s.lon})`);
    }
    const scaledH = round2(arch.stats.maxY * s.scale);
    const halfDiag = (Math.hypot(arch.stats.spanX, arch.stats.spanZ) / 2) * s.scale;
    const metaR = Math.ceil(halfDiag) + 2;
    const coll = scaleColl(arch.baseColl, s.scale);

    combinedI18n[s.name] = s.enName;
    combinedI18n[s.gu] = s.enGu;

    landmarks.push({
      category: 'hospital',
      variant: s.variant,
      hero: {
        id: s.id,
        name: s.name,
        gu: s.gu,
        lat: s.lat,
        lon: s.lon,
        h: scaledH,
        exclusionRadius: 26,
        kr: 1,
        est: 1,
      },
      demY: round2(demY),
      meta: {
        id: s.id,
        r: metaR,
        far: false,
        near: 1800,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.5,
        glb: arch.glb,
        ry: round3(s.ry),
        scale: round2(s.scale),
        coll,
        yOff: -1.5,
      },
      treeClear: [s.lat, s.lon, 28, `병원 ${s.name}`],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });

    siteSummary.push({
      id: s.id,
      variant: s.variant,
      scale: s.scale,
      demY: round2(demY),
      h: scaledH,
      nearestM: Math.round(s.nearestDist),
      nearestId: s.nearestId,
      nudgedM: s.nudgedM,
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/hospitals.json');
  const catalogDoc = {
    catalog: 'reusable-kr-hospitals',
    batch: 'reusable-kr-hospitals',
    reusable: true,
    testFile: 'tests/reusable-kr-hospitals.mjs',
    archetypes: built.map(a => ({
      variant: a.variant,
      id: a.id,
      glb: a.glb,
      manifest: `contributions/assets/${a.id}.json`,
      height: round2(a.stats.maxY),
      minY: round2(a.stats.minY),
      spanX: round2(a.stats.spanX),
      spanZ: round2(a.stats.spanZ),
      bytes: a.stats.bytes,
      triangles: a.stats.triangles,
      drawCalls: a.stats.drawCalls,
    })),
    i18n: combinedI18n,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');
  console.log(`[HOSPITAL-CAT] Wrote ${landmarks.length} hospital placements -> ${path.relative(REPO_ROOT, catalogPath)}`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
