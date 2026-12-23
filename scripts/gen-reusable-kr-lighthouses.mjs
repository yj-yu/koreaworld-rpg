// Procedural generator for 3 reusable Korean coastal lighthouse archetype GLBs
// and a declarative placement catalog across 23 real Korean coastal lighthouses.
//
// Builds:
//   1. public/models/heroes/shared-kr-lighthouse-white.glb      (height ~18.5 m, ~45-75 KB, 2 draw calls)
//   2. public/models/heroes/shared-kr-lighthouse-red.glb        (height ~13.5 m, ~35-65 KB, 2 draw calls)
//   3. public/models/heroes/shared-kr-lighthouse-octagonal.glb  (height ~16.5 m, ~45-75 KB, 2 draw calls)
//   4. contributions/assets/shared-kr-lighthouse-{white,red,octagonal}.json (CC-BY-SA-4.0)
//   5. scripts/regional-landmarks/reusable/lighthouses.json     (23 real coastal sites)
//
// Run: TERRARIUM_CACHE=/tmp/terrarium_lighthouses node scripts/gen-reusable-kr-lighthouses.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withoutOwn } from './lib/own-models.mjs';
import {
  BUCKET,
  PALETTE,
  createHeritageBuilder,
  exportHeritageGlb,
  hexToLinear,
  addBox,
  addTaperedBox,
  addPolyFrustum,
  addBlob,
  addTerrainPlinthSkirt,
  addKoreanPine,
  addStoneWall,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE_DIR = process.env.TERRARIUM_CACHE || '/tmp/terrarium_lighthouses';
const MIN_CLEARANCE_M = 250;

const round2 = v => Math.round(v * 100) / 100;
const round3 = v => Math.round(v * 1000) / 1000;

// Shared-vertex smooth multi-ring revolution lathe (compact bytes + clean shading).
function addSmoothLathe(b, { cx = 0, cz = 0, rings, sides = 14, angleOff = 0, bucket = 0, capTop = false } = {}) {
  const n = Math.max(6, Math.round(sides));
  const m = rings.length;
  if (m < 2) return;
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  for (let ri = 0; ri < m; ri++) {
    const cur = rings[ri];
    const prev = rings[Math.max(0, ri - 1)];
    const next = rings[Math.min(m - 1, ri + 1)];
    const dr = next.r - prev.r;
    const dy = next.y - prev.y;
    const len = Math.hypot(dr, dy) || 1;
    // Outward radial normal component = dy / len, vertical = -dr / len.
    const nr = dy / len;
    const ny = -dr / len;
    const col = hexToLinear(cur.hex);
    for (let si = 0; si < n; si++) {
      const a = angleOff + (si / n) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      positions.push(cx + ca * cur.r, cur.y, cz + sa * cur.r);
      normals.push(ca * nr, ny, sa * nr);
      colors.push(col[0], col[1], col[2]);
    }
  }
  for (let ri = 0; ri < m - 1; ri++) {
    const b0 = ri * n;
    const b1 = (ri + 1) * n;
    for (let si = 0; si < n; si++) {
      const sj = (si + 1) % n;
      indices.push(b0 + sj, b0 + si, b1 + si);
      indices.push(b0 + sj, b1 + si, b1 + sj);
    }
  }
  if (capTop) {
    const last = rings[m - 1];
    const col = hexToLinear(last.hex);
    const ci = positions.length / 3;
    positions.push(cx, last.y, cz);
    normals.push(0, 1, 0);
    colors.push(col[0], col[1], col[2]);
    const base = (m - 1) * n;
    for (let si = 0; si < n; si++) {
      const sj = (si + 1) % n;
      indices.push(ci, base + sj, base + si);
    }
  }
  b.pushIndexedMesh(bucket, positions, normals, colors, indices);
}

// Lean 3-sided prism strut (6 tris / 12 verts instead of 8 tris / 16 verts).
function addTriStrut(b, p0, p1, r, hex, bucket = 0) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  const len = Math.hypot(dx, dy, dz);
  if (!Number.isFinite(len) || len < 1e-4) return;
  const tx = dx / len, ty = dy / len, tz = dz / len;
  // Orthogonal basis (u, v) perpendicular to t.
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

  const ring = p => {
    const pts = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const ca = Math.cos(a) * r;
      const sa = Math.sin(a) * r;
      pts.push([p[0] + ux * ca + vx * sa, p[1] + uy * ca + vy * sa, p[2] + uz * ca + vz * sa]);
    }
    return pts;
  };
  const a = ring(p0);
  const e = ring(p1);
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    b.pushQuad(bucket, a[i], a[j], e[j], e[i], hex);
  }
}

// Compact gallery railing: continuous smooth top/mid ribbon rings + crisp stanchion posts.
function addGalleryRailing(b, {
  cx = 0, cz = 0, y0 = 0, height = 1.0, radius = 2.4,
  sides = 12, postCount = 8, postHex = '#32363d', topRailHex = '#a62b22', midRailHex = '#3c4048',
  angleOff = 0,
} = {}) {
  const yTop = y0 + height;
  const yMid = y0 + height * 0.52;
  // Continuous top and mid rail bands using shared-vertex rings.
  const makeBand = (yA, yB, hex) => {
    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];
    const col = hexToLinear(hex);
    for (let si = 0; si < sides; si++) {
      const a = angleOff + (si / sides) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      positions.push(cx + ca * radius, yA, cz + sa * radius, cx + ca * radius, yB, cz + sa * radius);
      normals.push(ca, 0, sa, ca, 0, sa);
      colors.push(col[0], col[1], col[2], col[0], col[1], col[2]);
      const sj = (si + 1) % sides;
      const i0 = si * 2, i1 = sj * 2;
      indices.push(i1, i0, i0 + 1, i1, i0 + 1, i1 + 1);
    }
    b.pushIndexedMesh(0, positions, normals, colors, indices);
  };
  makeBand(yTop - 0.08, yTop + 0.02, topRailHex);
  makeBand(yMid - 0.04, yMid + 0.04, midRailHex);
  for (let i = 0; i < postCount; i++) {
    const a = angleOff + (i / postCount) * Math.PI * 2;
    const px = cx + Math.cos(a) * radius;
    const pz = cz + Math.sin(a) * radius;
    addTriStrut(b, [px, y0, pz], [px, yTop, pz], 0.036, postHex, 0);
  }
}

// Recessed coastal window slit / porthole on a tower face (2 quads total).
function addTowerWindow(b, {
  cx = 0, cz = 0, yCenter = 5.0, radius = 2.1, angle = 0,
  halfW = 0.24, halfH = 0.48, frameHex = '#2f3742', glowHex = '#fce29c',
} = {}) {
  const nx = Math.cos(angle);
  const nz = Math.sin(angle);
  const tx = -nz;
  const tz = nx;
  const rFrame = radius + 0.045;
  const rGlass = radius + 0.075;
  const pt = (r, u, dy) => [cx + nx * r + tx * u, yCenter + dy, cz + nz * r + tz * u];

  const fw = halfW + 0.07;
  const fh = halfH + 0.07;
  b.pushQuad(0, pt(rFrame, -fw, -fh), pt(rFrame, fw, -fh), pt(rFrame, fw, fh), pt(rFrame, -fw, fh), frameHex);
  b.pushQuad(
    BUCKET.GLOW,
    pt(rGlass, -halfW, -halfH),
    pt(rGlass, halfW, -halfH),
    pt(rGlass, halfW, halfH),
    pt(rGlass, -halfW, halfH),
    glowHex
  );
}

// Concrete coastal breakwater tetrapod (4 splayed 3-sided tapered legs meeting at hub).
function addTetrapod(b, { x = 0, y = 0, z = 0, scale = 1.0, ry = 0, hex = '#8a8e92' } = {}) {
  const s = scale;
  const cosR = Math.cos(ry);
  const sinR = Math.sin(ry);
  const rot = ([lx, ly, lz]) => [
    x + (lx * cosR + lz * sinR) * s,
    y + ly * s,
    z + (-lx * sinR + lz * cosR) * s,
  ];
  const center = [x, y + 0.22 * s, z];
  const dirs = [
    [0.0, 1.05, 0.0],
    [0.98, -0.38, 0.0],
    [-0.49, -0.38, 0.85],
    [-0.49, -0.38, -0.85],
  ];
  for (const d of dirs) {
    addTriStrut(b, center, rot(d), 0.27 * s, hex, 0);
  }
}

// Pitched gable cottage roof with crisp white fascia overhang.
function addGableRoof(b, {
  cx = 0, cz = 0, yEave = 3.4, yPeak = 5.0,
  halfX = 2.75, halfZ = 2.25, overhang = 0.36,
  roofHex = '#923027', gableHex = '#ece9e1', fasciaHex = '#dad5ca',
} = {}) {
  const ox = halfX + overhang;
  const oz = halfZ + overhang;
  b.pushQuad(0, [cx - ox, yEave, cz + oz], [cx + ox, yEave, cz + oz], [cx + ox, yPeak, cz], [cx - ox, yPeak, cz], roofHex);
  b.pushQuad(0, [cx + ox, yEave, cz - oz], [cx - ox, yEave, cz - oz], [cx - ox, yPeak, cz], [cx + ox, yPeak, cz], '#7b2a22');
  addBox(b, cx - ox - 0.04, cx + ox + 0.04, yPeak - 0.05, yPeak + 0.10, cz - 0.11, cz + 0.11, '#69231c', 0);
  b.pushTri(0, [cx + halfX, yEave, cz + halfZ], [cx + halfX, yEave, cz - halfZ], [cx + halfX, yPeak, cz], gableHex);
  b.pushTri(0, [cx - halfX, yEave, cz - halfZ], [cx - halfX, yEave, cz + halfZ], [cx - halfX, yPeak, cz], gableHex);
  addBox(b, cx - ox, cx + ox, yEave - 0.12, yEave + 0.03, cz + oz - 0.07, cz + oz + 0.04, fasciaHex, 0);
  addBox(b, cx - ox, cx + ox, yEave - 0.12, yEave + 0.03, cz - oz - 0.04, cz - oz + 0.07, fasciaHex, 0);
}

// Lean coastal park bench ('timber' or 'granite') with crisp silhouette and low byte cost.
function addCoastalBench(b, { x = 0, z = 0, y = 0, length = 1.9, style = 'timber' } = {}) {
  const hl = length * 0.5;
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = x + sx * (hl * 0.66);
      addBox(b, lx - 0.14, lx + 0.14, y, y + 0.38, z - 0.22, z + 0.22, '#948e84', 0);
    }
    addBox(b, x - hl, x + hl, y + 0.38, y + 0.48, z - 0.28, z + 0.28, '#bcb6aa', 0);
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = x + sx * (hl * 0.72);
    addBox(b, lx - 0.05, lx + 0.05, y, y + 0.44, z - 0.24, z + 0.24, '#33312e', 0);
    addBox(b, lx - 0.04, lx + 0.04, y + 0.44, y + 0.84, z - 0.30, z - 0.22, '#33312e', 0);
  }
  addBox(b, x - hl, x + hl, y + 0.44, y + 0.50, z - 0.22, z + 0.22, PALETTE.cedarLight, 0);
  addBox(b, x - hl, x + hl, y + 0.62, y + 0.82, z - 0.31, z - 0.23, PALETTE.cedarDark, 0);
}

// Lean authentic Korean octagonal coastal stone lantern (seokdeung) using compact shared-vertex lathe.
function addCoastalStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.85 } = {}) {
  const s = scale;
  addBox(b, x - 0.44 * s, x + 0.44 * s, y, y + 0.24 * s, z - 0.44 * s, z + 0.44 * s, '#9c968b', 0);
  addSmoothLathe(b, {
    cx: x, cz: z, sides: 8, capTop: true,
    rings: [
      { y: y + 0.24 * s, r: 0.38 * s, hex: '#ada79c' },
      { y: y + 0.52 * s, r: 0.22 * s, hex: '#a39d92' },
      { y: y + 0.54 * s, r: 0.17 * s, hex: '#b6b0a5' },
      { y: y + 1.48 * s, r: 0.15 * s, hex: '#b6b0a5' },
      { y: y + 1.50 * s, r: 0.20 * s, hex: '#b8b2a7' },
      { y: y + 1.74 * s, r: 0.40 * s, hex: '#aca69b' },
    ],
  });
  addSmoothLathe(b, {
    cx: x, cz: z, sides: 8, bucket: BUCKET.GLOW, capTop: false,
    rings: [
      { y: y + 1.74 * s, r: 0.25 * s, hex: PALETTE.glowWarm },
      { y: y + 2.26 * s, r: 0.25 * s, hex: PALETTE.glowWarm },
    ],
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const mx = x + Math.cos(a) * 0.28 * s;
    const mz = z + Math.sin(a) * 0.28 * s;
    addTriStrut(b, [mx, y + 1.74 * s, mz], [mx, y + 2.26 * s, mz], 0.042 * s, '#aaa499', 0);
  }
  addSmoothLathe(b, {
    cx: x, cz: z, sides: 8, capTop: true,
    rings: [
      { y: y + 2.26 * s, r: 0.32 * s, hex: '#a8a296' },
      { y: y + 2.34 * s, r: 0.56 * s, hex: '#bab4a8' },
      { y: y + 2.60 * s, r: 0.16 * s, hex: '#b4aea2' },
      { y: y + 2.86 * s, r: 0.02 * s, hex: '#c0bab0' },
    ],
  });
}

// ============================================================================
// Archetype 1: shared-kr-lighthouse-white.glb (height ~18.5 m, 45-75 KB, 2 draws)
// Korean White Coastal Lighthouse + Keeper's Cottage + Viewing Deck + Pines
// ============================================================================
async function buildWhiteLighthouse() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.70, metal: 0.06 },
    emissive: [0.98, 0.78, 0.36],
    seed: 501,
  });

  // Ground terrace top at y = 1.5 m; deep basalt-granite skirt reaches -6.0 m.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -10.2, x1: 10.2, z0: -8.2, z1: 8.2,
    topY: Y0, skirtDepth: 7.5,
    topHex: '#b4aca0', sideHex: '#565a60', copingHex: '#938e86',
    batter: 0.95, courses: 2, topSurface: true,
  });

  // Coastal lawn turf pockets + dressed granite walkway promenade slabs.
  addBox(b, -9.8, -5.0, Y0, Y0 + 0.05, -7.8, 3.0, '#4f6a38', 0);
  addBox(b, 1.5, 9.8, Y0, Y0 + 0.05, -7.8, 2.2, '#57733e', 0);
  addBox(b, 0.1, 2.3, Y0, Y0 + 0.06, -7.6, 3.6, '#c8c2b6', 0);
  addBox(b, -2.5, 5.2, Y0, Y0 + 0.06, 1.6, 3.3, '#c4beb2', 0);

  // Coastal basalt outcrops tucked along the seaward cliff corners.
  const cliffRocks = [
    { x: -9.2, z: 6.4, rx: 1.6, ry: 0.95, rz: 1.35, seed: 511 },
    { x: 8.9, z: 6.5, rx: 1.65, ry: 1.05, rz: 1.35, seed: 513 },
    { x: 9.6, z: 4.1, rx: 1.15, ry: 0.72, rz: 1.05, seed: 514 },
  ];
  for (const rk of cliffRocks) {
    addBlob(b, {
      x: rk.x, y: Y0 + 0.15, z: rk.z, rx: rk.rx, ry: rk.ry, rz: rk.rz,
      shadeHex: '#33373d', midHex: '#484d54', sunHex: '#636972',
      jit: 0.18, sub: 0, flattenBottom: 0.65, seed: rk.seed,
    });
  }

  // White cylindrical tapering lighthouse tower at (-2.2, -1.2), maxY = 18.50 m.
  const tx = -2.2;
  const tz = -1.2;
  // Smooth multi-stage lathe: granite plinth -> white tapering tower -> flared gallery -> lantern drum -> crimson dome -> lightning rod.
  addSmoothLathe(b, {
    cx: tx, cz: tz, sides: 14, capTop: true,
    rings: [
      { y: Y0, r: 3.10, hex: '#928c83' },
      { y: Y0 + 0.55, r: 2.94, hex: '#9e988f' },
      { y: Y0 + 0.58, r: 2.78, hex: '#aba59b' },
      { y: Y0 + 1.05, r: 2.66, hex: '#b2aca2' },
      { y: Y0 + 1.08, r: 2.48, hex: '#ece9e2' },
      { y: Y0 + 5.20, r: 2.22, hex: '#f3f1ec' },
      { y: Y0 + 5.25, r: 2.34, hex: '#d8d3c9' },
      { y: Y0 + 5.48, r: 2.34, hex: '#d8d3c9' },
      { y: Y0 + 5.52, r: 2.20, hex: '#f1efe9' },
      { y: Y0 + 12.15, r: 1.76, hex: '#f5f3ee' },
      { y: Y0 + 12.68, r: 2.54, hex: '#ddd8ce' },
      { y: Y0 + 12.98, r: 2.58, hex: '#c8c3ba' },
      { y: Y0 + 13.00, r: 1.60, hex: '#ece8df' },
      { y: Y0 + 13.56, r: 1.60, hex: '#ece8df' },
      { y: Y0 + 13.58, r: 1.66, hex: '#b12b22' },
      { y: Y0 + 13.80, r: 1.66, hex: '#b12b22' },
    ],
  });
  // Emissive warm-amber lantern glass room (draw call 2: glow).
  addSmoothLathe(b, {
    cx: tx, cz: tz, sides: 12, bucket: BUCKET.GLOW, capTop: false,
    rings: [
      { y: Y0 + 13.78, r: 1.44, hex: '#ffdf88' },
      { y: Y0 + 15.22, r: 1.44, hex: '#ffd26b' },
    ],
  });
  // Crimson-red domed lantern cap + bronze ventilator ball + lightning rod (reaches 18.50 m).
  addSmoothLathe(b, {
    cx: tx, cz: tz, sides: 12, capTop: true,
    rings: [
      { y: Y0 + 15.18, r: 1.64, hex: '#2e333a' },
      { y: Y0 + 15.34, r: 1.68, hex: '#2e333a' },
      { y: Y0 + 15.36, r: 1.60, hex: '#b62c24' },
      { y: Y0 + 15.80, r: 1.24, hex: '#b02921' },
      { y: Y0 + 16.20, r: 0.56, hex: '#9e221b' },
      { y: Y0 + 16.40, r: 0.16, hex: '#8c1d17' },
      { y: Y0 + 16.50, r: 0.21, hex: '#78563c' },
      { y: Y0 + 16.62, r: 0.14, hex: '#6c4d36' },
      { y: Y0 + 16.64, r: 0.042, hex: '#525861' },
      { y: Y0 + 17.00, r: 0.014, hex: '#525861' },
    ],
  });
  // 6 dark-steel glazing astragals framing the glowing lantern room.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const mx = tx + Math.cos(a) * 1.50;
    const mz = tz + Math.sin(a) * 1.50;
    addTriStrut(b, [mx, Y0 + 13.76, mz], [mx, Y0 + 15.26, mz], 0.040, '#2d3138', 0);
  }
  // Observation gallery railing (crimson top rail + charcoal mid rail + 8 posts).
  addGalleryRailing(b, {
    cx: tx, cz: tz, y0: Y0 + 12.98, height: 1.02, radius: 2.48,
    sides: 12, postCount: 8, postHex: '#2f343c', topRailHex: '#b12b22', midRailHex: '#3b4048',
  });

  // Entrance vestibule on +Z with coastal navy door and warm transom.
  addBox(b, tx - 0.90, tx + 0.90, Y0, Y0 + 0.45, tz + 2.35, tz + 3.45, '#9d978e', 0);
  addBox(b, tx - 0.80, tx + 0.80, Y0 + 0.45, Y0 + 2.95, tz + 1.75, tz + 3.15, '#f0eee8', 0);
  addBox(b, tx - 0.90, tx + 0.90, Y0 + 2.95, Y0 + 3.18, tz + 1.65, tz + 3.28, '#a62b22', 0);
  b.pushQuad(0, [tx - 0.44, Y0 + 0.45, tz + 3.18], [tx + 0.44, Y0 + 0.45, tz + 3.18], [tx + 0.44, Y0 + 2.22, tz + 3.18], [tx - 0.44, Y0 + 2.22, tz + 3.18], '#28496a');
  b.pushQuad(BUCKET.GLOW, [tx - 0.36, Y0 + 2.34, tz + 3.19], [tx + 0.36, Y0 + 2.34, tz + 3.19], [tx + 0.36, Y0 + 2.70, tz + 3.19], [tx - 0.36, Y0 + 2.70, tz + 3.19], '#fce29c');

  // Vertical recessed tower shaft windows.
  addTowerWindow(b, { cx: tx, cz: tz, yCenter: Y0 + 4.0, radius: 2.30, angle: Math.PI * 0.5 });
  addTowerWindow(b, { cx: tx, cz: tz, yCenter: Y0 + 7.6, radius: 2.06, angle: Math.PI * 0.5 });
  addTowerWindow(b, { cx: tx, cz: tz, yCenter: Y0 + 7.6, radius: 2.06, angle: Math.PI * 1.15 });
  addTowerWindow(b, { cx: tx, cz: tz, yCenter: Y0 + 10.7, radius: 1.84, angle: 0 });

  // Adjacent modest white-walled keeper's cottage (등대 관사) at (5.0, -2.5).
  const kx = 5.0;
  const kz = -2.5;
  addBox(b, kx - 2.95, kx + 2.95, Y0, Y0 + 0.36, kz - 2.45, kz + 2.45, '#8e887f', 0);
  addBox(b, kx - 2.75, kx + 2.75, Y0 + 0.36, Y0 + 3.05, kz - 2.25, kz + 2.25, '#f0ede6', 0);
  addGableRoof(b, {
    cx: kx, cz: kz, yEave: Y0 + 3.00, yPeak: Y0 + 4.45,
    halfX: 2.75, halfZ: 2.25, overhang: 0.36,
    roofHex: '#923027', gableHex: '#ece9e1', fasciaHex: '#dad5ca',
  });
  addBox(b, kx + 1.55, kx + 2.05, Y0 + 3.55, Y0 + 4.90, kz - 1.25, kz - 0.75, '#7c5045', 0);
  // Cottage door + awning + warm glowing windows (flush quads for lean geometry).
  b.pushQuad(0, [kx - 0.48, Y0 + 0.36, kz + 2.28], [kx + 0.42, Y0 + 0.36, kz + 2.28], [kx + 0.42, Y0 + 2.24, kz + 2.28], [kx - 0.48, Y0 + 2.24, kz + 2.28], '#2d4c6b');
  addBox(b, kx - 0.74, kx + 0.64, Y0 + 2.28, Y0 + 2.44, kz + 2.22, kz + 2.76, '#8a3128', 0);
  for (const wx of [kx - 1.72, kx + 1.58]) {
    b.pushQuad(0, [wx - 0.56, Y0 + 1.05, kz + 2.275], [wx + 0.56, Y0 + 1.05, kz + 2.275], [wx + 0.56, Y0 + 2.15, kz + 2.275], [wx - 0.56, Y0 + 2.15, kz + 2.275], '#363c44');
    b.pushQuad(BUCKET.GLOW, [wx - 0.46, Y0 + 1.14, kz + 2.295], [wx + 0.46, Y0 + 1.14, kz + 2.295], [wx + 0.46, Y0 + 2.06, kz + 2.295], [wx - 0.46, Y0 + 2.06, kz + 2.295], '#fce29c');
  }
  b.pushQuad(0, [kx + 2.775, Y0 + 1.05, kz + 0.58], [kx + 2.775, Y0 + 1.05, kz - 0.58], [kx + 2.775, Y0 + 2.15, kz - 0.58], [kx + 2.775, Y0 + 2.15, kz + 0.58], '#363c44');
  b.pushQuad(BUCKET.GLOW, [kx + 2.795, Y0 + 1.14, kz + 0.48], [kx + 2.795, Y0 + 1.14, kz - 0.48], [kx + 2.795, Y0 + 2.06, kz - 0.48], [kx + 2.795, Y0 + 2.06, kz + 0.48], '#fce29c');

  // Timber coastal viewing deck (+Z seaward side) with continuous safety railings and benches.
  const deckY = Y0 + 0.34;
  addBox(b, -6.0, 6.2, Y0, deckY - 0.06, 3.6, 7.4, '#59412e', 0, { top: false });
  addBox(b, -6.1, 6.3, deckY - 0.06, deckY, 3.5, 7.5, '#9d6e41', 0);
  // Continuous deck safety rail beams (south, west, east) + corner/mid posts.
  addBox(b, -6.05, 6.25, deckY + 0.94, deckY + 1.04, 7.28, 7.42, '#8c5e34', 0);
  addBox(b, -6.05, 6.25, deckY + 0.50, deckY + 0.56, 7.31, 7.39, '#383d45', 0);
  addBox(b, -6.05, -5.91, deckY + 0.94, deckY + 1.04, 3.65, 7.42, '#8c5e34', 0);
  addBox(b, -6.02, -5.94, deckY + 0.50, deckY + 0.56, 3.65, 7.39, '#383d45', 0);
  addBox(b, 6.11, 6.25, deckY + 0.94, deckY + 1.04, 3.65, 7.42, '#8c5e34', 0);
  addBox(b, 6.14, 6.22, deckY + 0.50, deckY + 0.56, 3.65, 7.39, '#383d45', 0);
  const deckPosts = [
    [-5.98, 3.70], [-5.98, 7.35], [-2.0, 7.35], [2.0, 7.35], [6.18, 7.35], [6.18, 3.70],
  ];
  for (const [rx, rz] of deckPosts) {
    addTriStrut(b, [rx, deckY, rz], [rx, deckY + 1.02, rz], 0.055, '#5a3d27', 0);
  }

  // 2 coastal timber viewing benches on deck.
  addCoastalBench(b, { x: -3.2, z: 5.1, y: deckY, length: 1.9, style: 'timber' });
  addCoastalBench(b, { x: 3.4, z: 5.1, y: deckY, length: 1.9, style: 'timber' });

  // 2 wind-sculpted coastal Korean red pines framing the headland.
  addKoreanPine(b, { x: -7.6, z: -4.8, y: Y0 + 0.04, scale: 0.95, leanX: 0.55, leanZ: -0.65, seed: 531, detail: 'low' });
  addKoreanPine(b, { x: 8.1, z: 1.5, y: Y0 + 0.04, scale: 0.88, leanX: -0.45, leanZ: -0.60, seed: 533, detail: 'low' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/shared-kr-lighthouse-white.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'kr_lh_white', outPath });
  return {
    variant: 'white',
    id: 'shared-kr-lighthouse-white',
    glb: 'models/heroes/shared-kr-lighthouse-white.glb',
    nameKo: '한국 백색 해안 등대 및 공원',
    nameEn: 'Korean White Coastal Lighthouse & Park Archetype',
    repOrigin: [129.36072, 35.35878],
    stats,
    baseColl: [
      [-5.1, 0.7, -4.1, 2.2, round2(stats.maxY)],
      [2.1, 7.9, -4.9, 0.0, 5.8],
      [-6.2, 6.4, 3.5, 7.5, 2.5],
    ],
    notes: 'Original reusable procedural GLB archetype of a Korean white cylindrical coastal lighthouse and scenic cliffside park, generated by scripts/gen-reusable-kr-lighthouses.mjs. Features a deep basalt-granite coastal cliff foundation skirt extending to -6.0 m, tapering white cylindrical tower (18.5 m total height) with corbeled observation gallery, red-and-charcoal handrail, emissive warm-amber beacon lantern room, crimson domed cap and lightning rod, adjacent white-walled keeper cottage with warm lit windows, timber coastal viewing deck with railings and benches, granite walkways, basalt outcrops, and wind-sculpted Korean pines. Shared across real coastal lighthouse placements in scripts/regional-landmarks/reusable/lighthouses.json (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// Archetype 2: shared-kr-lighthouse-red.glb (height ~13.5 m, 35-65 KB, 2 draws)
// Korean Crimson-Red Breakwater Lighthouse + Concrete Pier + Tetrapods + Solar
// ============================================================================
async function buildRedLighthouse() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.66, metal: 0.14 },
    emissive: [1.0, 0.52, 0.24],
    seed: 601,
  });

  // Breakwater concrete deck sits at y = 1.5 m; heavy caisson skirt drops to -6.0 m.
  const Y0 = 1.5;
  addSmoothLathe(b, {
    cx: 0, cz: 0, sides: 10, capTop: true,
    rings: [
      { y: -6.0, r: 6.45, hex: '#50555a' },
      { y: -1.6, r: 6.05, hex: '#5a5f64' },
      { y: -1.55, r: 6.05, hex: '#767a7f' },
      { y: Y0 - 0.34, r: 5.75, hex: '#808488' },
      { y: Y0 - 0.30, r: 5.85, hex: '#b4b2ac' },
      { y: Y0, r: 5.80, hex: '#bab8b2' },
    ],
  });

  // Concrete breakwater approach stem extending toward -Z with yellow-black safety curb.
  addTaperedBox(b, -3.5, 3.5, -7.8, -4.0, -3.1, 3.1, -7.6, -4.0, -6.0, Y0 - 0.32, '#6c7075', false, 0);
  addBox(b, -3.15, 3.15, Y0 - 0.32, Y0, -7.65, -4.0, '#b2b0aa', 0);
  for (const sx of [-2.96, 2.96]) {
    addBox(b, sx - 0.17, sx + 0.17, Y0, Y0 + 0.20, -7.50, -5.85, '#d8a628', 0);
    addBox(b, sx - 0.17, sx + 0.17, Y0, Y0 + 0.20, -5.85, -4.20, '#2d3136', 0);
  }

  // Weathered concrete breakwater tetrapods + armor boulders along seaward base.
  const tetrapodAngles = [-0.45, 0.12, 0.68, 1.25, 1.85, 2.45, 3.05];
  for (let i = 0; i < tetrapodAngles.length; i++) {
    const a = tetrapodAngles[i];
    const r = 6.25 + (i % 2) * 0.42;
    addTetrapod(b, {
      x: Math.cos(a) * r,
      y: Y0 - 1.30 + (i % 3) * 0.22,
      z: Math.sin(a) * r,
      scale: 0.98 + (i % 2) * 0.14,
      ry: a * 1.7 + i * 0.6,
      hex: i % 2 === 0 ? '#8c9094' : '#7a7e82',
    });
  }
  const boulders = [
    { x: -6.0, z: -2.0, rx: 1.20, ry: 0.88, rz: 1.10, seed: 611 },
    { x: 6.1, z: -1.9, rx: 1.25, ry: 0.90, rz: 1.10, seed: 612 },
    { x: 0.2, z: 6.4, rx: 1.30, ry: 0.85, rz: 1.15, seed: 613 },
  ];
  for (const rk of boulders) {
    addBlob(b, {
      x: rk.x, y: Y0 - 1.25, z: rk.z, rx: rk.rx, ry: rk.ry, rz: rk.rz,
      shadeHex: '#3c4046', midHex: '#51565d', sunHex: '#6a7078',
      jit: 0.18, sub: 0, flattenBottom: 0.70, seed: rk.seed,
    });
  }

  // Bold Korean maritime crimson-red circular/tapered tower (smooth lathe, reaches 13.50 m).
  addSmoothLathe(b, {
    cx: 0, cz: 0, sides: 14, capTop: true,
    rings: [
      { y: Y0, r: 2.55, hex: '#94928c' },
      { y: Y0 + 0.78, r: 2.30, hex: '#a09e98' },
      { y: Y0 + 0.80, r: 2.18, hex: '#a81f1b' },
      { y: Y0 + 2.05, r: 1.78, hex: '#b8241f' },
      { y: Y0 + 5.00, r: 1.54, hex: '#c42823' },
      { y: Y0 + 5.03, r: 1.58, hex: '#f0eee8' },
      { y: Y0 + 5.55, r: 1.54, hex: '#ebe8e0' },
      { y: Y0 + 5.58, r: 1.50, hex: '#c22722' },
      { y: Y0 + 7.60, r: 1.32, hex: '#ba241f' },
      { y: Y0 + 8.15, r: 2.14, hex: '#a61e1a' },
      { y: Y0 + 8.40, r: 2.20, hex: '#c4c2bc' },
      { y: Y0 + 8.42, r: 1.24, hex: '#b6241f' },
      { y: Y0 + 9.25, r: 1.24, hex: '#b6241f' },
    ],
  });
  // Emissive warm red-amber beacon lantern glass dome (draw call 2: glow).
  addSmoothLathe(b, {
    cx: 0, cz: 0, sides: 12, bucket: BUCKET.GLOW, capTop: false,
    rings: [
      { y: Y0 + 9.25, r: 1.08, hex: '#ffb866' },
      { y: Y0 + 10.65, r: 1.06, hex: '#ff9f47' },
    ],
  });
  // Crimson dome cap + lightning rod finial (Y0 + 12.0 = 13.50 m).
  addSmoothLathe(b, {
    cx: 0, cz: 0, sides: 12, capTop: true,
    rings: [
      { y: Y0 + 10.62, r: 1.24, hex: '#b2221d' },
      { y: Y0 + 11.10, r: 0.86, hex: '#a41e1a' },
      { y: Y0 + 11.42, r: 0.22, hex: '#941a16' },
      { y: Y0 + 11.44, r: 0.045, hex: '#5f6670' },
      { y: Y0 + 12.00, r: 0.014, hex: '#5f6670' },
    ],
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const mx = Math.cos(a) * 1.13;
    const mz = Math.sin(a) * 1.13;
    addTriStrut(b, [mx, Y0 + 9.22, mz], [mx, Y0 + 10.68, mz], 0.036, '#581917', 0);
  }
  // Upper gallery white galvanized handrail.
  addGalleryRailing(b, {
    cx: 0, cz: 0, y0: Y0 + 8.40, height: 0.98, radius: 2.10,
    sides: 12, postCount: 8, postHex: '#dcdfe3', topRailHex: '#f0eee8', midRailHex: '#c4c8ce',
  });

  // Recessed watertight steel hatch door on -Z (breakwater approach side).
  addBox(b, -0.50, 0.50, Y0 + 0.78, Y0 + 2.52, -2.18, -1.78, '#8f1b17', 0);
  b.pushQuad(0, [0.38, Y0 + 0.90, -2.20], [-0.38, Y0 + 0.90, -2.20], [-0.38, Y0 + 2.40, -2.20], [0.38, Y0 + 2.40, -2.20], '#3b4149');

  // External galvanized steel access ladder + safety cage climbing the -Z face.
  const ladderZ = -2.06;
  addTriStrut(b, [-0.24, Y0 + 0.75, ladderZ], [-0.24, Y0 + 8.42, -1.58], 0.030, '#cfd4da', 0);
  addTriStrut(b, [0.24, Y0 + 0.75, ladderZ], [0.24, Y0 + 8.42, -1.58], 0.030, '#cfd4da', 0);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const ly = Y0 + 1.15 + t * 7.00;
    const lz = ladderZ + t * (-1.58 - ladderZ);
    addTriStrut(b, [-0.24, ly, lz], [0.24, ly, lz], 0.022, '#b8bec6', 0);
  }
  // 3 safety cage hoops on upper ladder.
  for (let i = 0; i < 3; i++) {
    const t = 0.48 + i * 0.20;
    const cy = Y0 + 1.15 + t * 7.00;
    const cz = ladderZ + t * (-1.58 - ladderZ) - 0.34;
    addBox(b, -0.32, 0.32, cy - 0.025, cy + 0.025, cz, cz + 0.05, '#aeb5bd', 0);
  }

  // 4 cast-iron safety mooring bollards around the pier head perimeter.
  const bollardAngles = [0.50, 1.55, 2.60, -0.55];
  for (const a of bollardAngles) {
    const bx = Math.cos(a) * 4.75;
    const bz = Math.sin(a) * 4.75;
    addSmoothLathe(b, {
      cx: bx, cz: bz, sides: 8, capTop: true,
      rings: [
        { y: Y0, r: 0.34, hex: '#383d44' },
        { y: Y0 + 0.16, r: 0.30, hex: '#383d44' },
        { y: Y0 + 0.18, r: 0.18, hex: '#d8a628' },
        { y: Y0 + 0.64, r: 0.19, hex: '#d8a628' },
        { y: Y0 + 0.74, r: 0.25, hex: '#c8961e' },
      ],
    });
  }

  // Solar panel accent array powering the automated breakwater beacon.
  const sx = 2.95;
  const sz = 2.05;
  addTriStrut(b, [sx - 0.65, Y0, sz - 0.15], [sx - 0.65, Y0 + 1.55, sz - 0.15], 0.055, '#b8bfc7', 0);
  addTriStrut(b, [sx + 0.65, Y0, sz - 0.15], [sx + 0.65, Y0 + 1.55, sz - 0.15], 0.055, '#b8bfc7', 0);
  addTriStrut(b, [sx - 0.65, Y0, sz + 0.45], [sx - 0.65, Y0 + 1.05, sz + 0.45], 0.045, '#b8bfc7', 0);
  addTriStrut(b, [sx + 0.65, Y0, sz + 0.45], [sx + 0.65, Y0 + 1.05, sz + 0.45], 0.045, '#b8bfc7', 0);
  b.pushQuad(0, [sx - 0.92, Y0 + 1.02, sz + 0.56], [sx + 0.92, Y0 + 1.02, sz + 0.56], [sx + 0.92, Y0 + 1.72, sz - 0.28], [sx - 0.92, Y0 + 1.72, sz - 0.28], '#c9cfd6');
  b.pushQuad(0, [sx - 0.84, Y0 + 1.07, sz + 0.52], [sx + 0.84, Y0 + 1.07, sz + 0.52], [sx + 0.84, Y0 + 1.73, sz - 0.23], [sx - 0.84, Y0 + 1.73, sz - 0.23], '#1e3a5f');
  addBox(b, sx - 0.36, sx + 0.36, Y0, Y0 + 0.78, sz - 0.18, sz + 0.30, '#cfd4da', 0);

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/shared-kr-lighthouse-red.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'kr_lh_red', outPath });
  return {
    variant: 'red',
    id: 'shared-kr-lighthouse-red',
    glb: 'models/heroes/shared-kr-lighthouse-red.glb',
    nameKo: '한국 적색 방파제 등대',
    nameEn: 'Korean Red Breakwater Lighthouse Archetype',
    repOrigin: [129.19311, 35.16047],
    stats,
    baseColl: [
      [-2.5, 2.5, -2.5, 2.5, round2(stats.maxY)],
      [2.0, 3.9, 1.6, 2.7, 3.3],
    ],
    notes: 'Original reusable procedural GLB archetype of a Korean maritime crimson-red breakwater lighthouse, generated by scripts/gen-reusable-kr-lighthouses.mjs. Features a deep weathered concrete breakwater caisson foundation skirt down to -6.0 m, concrete armor tetrapods and boulders, yellow-and-black harbor edge curb, bold crimson-red tapering tower (13.5 m total height) with white recognition collar, watertight steel hatch, external caged steel access ladder, upper gallery handrail, warm red-amber emissive beacon lantern dome, mooring bollards, and solar panel power rack. Shared across real breakwater lighthouse placements in scripts/regional-landmarks/reusable/lighthouses.json (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// Archetype 3: shared-kr-lighthouse-octagonal.glb (height ~16.5 m, 45-75 KB, 2 draws)
// Early-20th-Century Korean Octagonal Heritage Lighthouse + Coastal Park
// ============================================================================
async function buildOctagonalLighthouse() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.08 },
    emissive: [0.96, 0.76, 0.34],
    seed: 701,
  });

  // Heritage stone terrace sits at y = 1.5 m; dressed granite cliff skirt drops to -6.0 m.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -9.6, x1: 9.6, z0: -8.4, z1: 8.4,
    topY: Y0, skirtDepth: 7.5,
    topHex: '#bcb5a7', sideHex: '#7d776e', copingHex: '#a7a094',
    batter: 0.85, courses: 2, topSurface: true,
  });

  // Soft coastal lawn pockets + dressed granite entrance promenade.
  addBox(b, -9.1, -4.8, Y0, Y0 + 0.05, -7.8, 3.2, '#4e6937', 0);
  addBox(b, 4.8, 9.1, Y0, Y0 + 0.05, -7.8, 3.2, '#54703c', 0);
  addBox(b, -1.65, 1.65, Y0, Y0 + 0.06, 2.8, 8.2, '#cdc7bb', 0);

  // Octagonal heritage lighthouse centered at (0, -0.8), maxY = 16.50 m.
  const cx = 0;
  const cz = -0.8;
  const octOff = Math.PI / 8;

  // Stepped 3-tier octagonal granite plinth (shared-vertex 8-sided lathe).
  addSmoothLathe(b, {
    cx, cz, sides: 8, angleOff: octOff, capTop: true,
    rings: [
      { y: Y0, r: 4.30, hex: '#948e84' },
      { y: Y0 + 0.42, r: 4.18, hex: '#9b958a' },
      { y: Y0 + 0.44, r: 3.82, hex: '#a49e93' },
      { y: Y0 + 0.86, r: 3.72, hex: '#a9a398' },
      { y: Y0 + 0.88, r: 3.36, hex: '#b2aca0' },
      { y: Y0 + 1.32, r: 3.26, hex: '#b6b0a4' },
    ],
  });

  // Front granite entrance stairs ascending to arched doorway on +Z (4 crisp steps + cheek walls).
  for (let s = 0; s < 4; s++) {
    const sy0 = Y0 + s * 0.33;
    const sy1 = sy0 + 0.33;
    const sz1 = cz + 4.75 - s * 0.40;
    addBox(b, cx - 1.15, cx + 1.15, sy0, sy1, cz + 2.95, sz1, s % 2 === 0 ? '#b7b1a5' : '#ada79b', 0);
  }
  for (const sx of [-1, 1]) {
    addBox(b, cx + sx * 1.15, cx + sx * 1.46, Y0, Y0 + 1.54, cz + 2.95, cz + 4.80, '#9d978c', 0);
  }

  // Classic early-20th-century projecting arched entrance portal on +Z.
  addBox(b, cx - 1.24, cx + 1.24, Y0 + 1.32, Y0 + 4.08, cz + 2.30, cz + 3.22, '#dfd8c9', 0);
  addBox(b, cx - 1.26, cx - 0.90, Y0 + 1.32, Y0 + 3.92, cz + 3.08, cz + 3.34, '#b8b1a4', 0);
  addBox(b, cx + 0.90, cx + 1.26, Y0 + 1.32, Y0 + 3.92, cz + 3.08, cz + 3.34, '#b8b1a4', 0);
  addBox(b, cx - 1.40, cx + 1.40, Y0 + 3.96, Y0 + 4.22, cz + 2.25, cz + 3.44, '#a69f92', 0);
  addTaperedBox(b, cx - 1.35, cx + 1.35, cz + 2.30, cz + 3.38, cx - 0.12, cx + 0.12, cz + 2.55, cz + 3.15, Y0 + 4.22, Y0 + 4.78, '#c6bfb0', true, 0);
  b.pushQuad(0, [cx - 0.64, Y0 + 1.32, cz + 3.245], [cx + 0.64, Y0 + 1.32, cz + 3.245], [cx + 0.64, Y0 + 3.10, cz + 3.245], [cx - 0.64, Y0 + 3.10, cz + 3.245], '#4c3525');
  // Arched glowing fanlight transom + stone arch voussoir ring.
  const archR = 0.64;
  const archY = Y0 + 3.12;
  for (let i = 0; i < 5; i++) {
    const a0 = (i / 5) * Math.PI;
    const a1 = ((i + 1) / 5) * Math.PI;
    b.pushTri(
      BUCKET.GLOW,
      [cx, archY, cz + 3.26],
      [cx + Math.cos(a0) * archR, archY + Math.sin(a0) * archR, cz + 3.26],
      [cx + Math.cos(a1) * archR, archY + Math.sin(a1) * archR, cz + 3.26],
      '#fce29c'
    );
    b.pushQuad(
      0,
      [cx + Math.cos(a0) * archR, archY + Math.sin(a0) * archR, cz + 3.27],
      [cx + Math.cos(a0) * (archR + 0.18), archY + Math.sin(a0) * (archR + 0.18), cz + 3.27],
      [cx + Math.cos(a1) * (archR + 0.18), archY + Math.sin(a1) * (archR + 0.18), cz + 3.27],
      [cx + Math.cos(a1) * archR, archY + Math.sin(a1) * archR, cz + 3.27],
      '#b3aca0'
    );
  }

  // Crisp flat-faceted cream-white octagonal masonry shaft with horizontal stringcourse molding bands.
  addPolyFrustum(b, { cx, cz, y0: Y0 + 1.32, y1: Y0 + 3.25, r0: 2.96, r1: 2.82, sides: 8, angleOff: octOff, hex: '#d4cdbe', altHex: '#cbc4b4', capTop: false });
  addSmoothLathe(b, {
    cx, cz, sides: 8, angleOff: octOff, capTop: false,
    rings: [
      { y: Y0 + 3.25, r: 2.82, hex: '#aca598' },
      { y: Y0 + 3.27, r: 3.04, hex: '#aca598' },
      { y: Y0 + 3.52, r: 3.00, hex: '#b5aea0' },
      { y: Y0 + 3.54, r: 2.74, hex: '#aca598' },
    ],
  });
  addPolyFrustum(b, { cx, cz, y0: Y0 + 3.52, y1: Y0 + 6.80, r0: 2.74, r1: 2.46, sides: 8, angleOff: octOff, hex: '#ede6d6', altHex: '#e4dccb', capTop: false });
  addSmoothLathe(b, {
    cx, cz, sides: 8, angleOff: octOff, capTop: false,
    rings: [
      { y: Y0 + 6.80, r: 2.46, hex: '#c8c0b1' },
      { y: Y0 + 6.82, r: 2.60, hex: '#c8c0b1' },
      { y: Y0 + 7.04, r: 2.58, hex: '#cfc7b8' },
      { y: Y0 + 7.06, r: 2.42, hex: '#c8c0b1' },
    ],
  });
  addPolyFrustum(b, { cx, cz, y0: Y0 + 7.04, y1: Y0 + 10.10, r0: 2.42, r1: 2.12, sides: 8, angleOff: octOff, hex: '#efe8d9', altHex: '#e6dfce', capTop: false });

  // Heritage slit windows on alternating octagonal flat faces.
  addTowerWindow(b, { cx, cz, yCenter: Y0 + 5.2, radius: 2.38, angle: 0, frameHex: '#4b3b2d' });
  addTowerWindow(b, { cx, cz, yCenter: Y0 + 5.2, radius: 2.38, angle: Math.PI, frameHex: '#4b3b2d' });
  addTowerWindow(b, { cx, cz, yCenter: Y0 + 8.5, radius: 2.09, angle: Math.PI * 0.5, frameHex: '#4b3b2d' });
  addTowerWindow(b, { cx, cz, yCenter: Y0 + 8.5, radius: 2.09, angle: Math.PI * 1.5, frameHex: '#4b3b2d' });

  // Corbeled octagonal observation balcony + lantern drum (shared-vertex 8-sided lathe).
  addSmoothLathe(b, {
    cx, cz, sides: 8, angleOff: octOff, capTop: true,
    rings: [
      { y: Y0 + 10.10, r: 2.12, hex: '#cfc8b9' },
      { y: Y0 + 10.55, r: 2.54, hex: '#c9c2b4' },
      { y: Y0 + 10.58, r: 2.62, hex: '#c4bdb0' },
      { y: Y0 + 10.92, r: 2.94, hex: '#beb7aa' },
      { y: Y0 + 11.18, r: 2.98, hex: '#b6afa2' },
      { y: Y0 + 11.20, r: 1.82, hex: '#e0d8c9' },
      { y: Y0 + 11.82, r: 1.82, hex: '#ded6c7' },
      { y: Y0 + 11.84, r: 1.88, hex: '#3d5f54' },
      { y: Y0 + 12.02, r: 1.88, hex: '#3d5f54' },
    ],
  });
  addGalleryRailing(b, {
    cx, cz, y0: Y0 + 11.18, height: 1.00, radius: 2.86,
    sides: 8, postCount: 8, angleOff: octOff, postHex: '#2f3a37', topRailHex: '#3c5950', midRailHex: '#333e3b',
  });

  // Faceted octagonal glass lantern house with warm beacon glow (draw call 2: glow).
  addPolyFrustum(b, {
    cx, cz, y0: Y0 + 12.02, y1: Y0 + 13.48, r0: 1.66, r1: 1.66,
    sides: 8, angleOff: octOff, hex: '#ffe399', altHex: '#f7d176', bucket: BUCKET.GLOW, capTop: false,
  });
  for (let i = 0; i < 8; i++) {
    const a = octOff + (i / 8) * Math.PI * 2;
    const mx = cx + Math.cos(a) * 1.72;
    const mz = cz + Math.sin(a) * 1.72;
    addTriStrut(b, [mx, Y0 + 12.00, mz], [mx, Y0 + 13.52, mz], 0.038, '#335247', 0);
  }
  // Verdigris bronze-green octagonal domed roof + cupola + finial (reaches 16.50 m).
  addSmoothLathe(b, {
    cx, cz, sides: 8, angleOff: octOff, capTop: true,
    rings: [
      { y: Y0 + 13.46, r: 1.86, hex: '#37584d' },
      { y: Y0 + 13.68, r: 1.92, hex: '#37584d' },
      { y: Y0 + 13.70, r: 1.80, hex: '#436e5f' },
      { y: Y0 + 14.12, r: 1.32, hex: '#497666' },
      { y: Y0 + 14.48, r: 0.56, hex: '#4b7a69' },
      { y: Y0 + 14.66, r: 0.20, hex: '#385d50' },
      { y: Y0 + 14.68, r: 0.052, hex: '#496e60' },
      { y: Y0 + 15.00, r: 0.014, hex: '#496e60' },
    ],
  });

  // Low stone heritage perimeter wall with welcoming front entry opening on +Z.
  addStoneWall(b, { x0: -9.2, z0: -7.9, x1: 9.2, z1: -7.9, y: Y0, height: 1.05, thick: 0.44, style: 'terrace' });
  addStoneWall(b, { x0: -9.2, z0: -7.9, x1: -9.2, z1: 7.9, y: Y0, height: 1.05, thick: 0.44, style: 'terrace' });
  addStoneWall(b, { x0: 9.2, z0: -7.9, x1: 9.2, z1: 7.9, y: Y0, height: 1.05, thick: 0.44, style: 'terrace' });
  addStoneWall(b, { x0: -9.2, z0: 7.9, x1: -2.4, z1: 7.9, y: Y0, height: 1.05, thick: 0.44, style: 'terrace' });
  addStoneWall(b, { x0: 2.4, z0: 7.9, x1: 9.2, z1: 7.9, y: Y0, height: 1.05, thick: 0.44, style: 'terrace' });

  // Coastal Korean stone lantern beside the heritage front walkway + 2 granite benches.
  addCoastalStoneLantern(b, { x: -2.8, z: 5.4, y: Y0 + 0.02, scale: 0.88 });
  addCoastalBench(b, { x: -5.6, z: 5.2, y: Y0 + 0.02, length: 1.9, style: 'granite' });
  addCoastalBench(b, { x: 5.2, z: 5.2, y: Y0 + 0.02, length: 1.9, style: 'granite' });

  // Coastal pine grove framing the heritage courtyard.
  addKoreanPine(b, { x: -7.0, z: -5.0, y: Y0 + 0.04, scale: 0.94, leanX: 0.50, leanZ: 0.35, seed: 721, detail: 'low' });
  addKoreanPine(b, { x: 7.1, z: -4.8, y: Y0 + 0.04, scale: 0.90, leanX: -0.55, leanZ: 0.30, seed: 722, detail: 'low' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/shared-kr-lighthouse-octagonal.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'kr_lh_oct', outPath });
  return {
    variant: 'octagonal',
    id: 'shared-kr-lighthouse-octagonal',
    glb: 'models/heroes/shared-kr-lighthouse-octagonal.glb',
    nameKo: '한국 근대 팔각 등대 및 해안 공원',
    nameEn: 'Korean Historic Octagonal Lighthouse & Coastal Park Archetype',
    repOrigin: [129.44042, 35.49456],
    stats,
    baseColl: [
      [-4.1, 4.1, -4.9, 3.3, round2(stats.maxY)],
      [-9.4, 9.4, -8.1, -7.6, 2.6],
      [-9.4, -8.9, -7.9, 8.1, 2.6],
      [8.9, 9.4, -7.9, 8.1, 2.6],
    ],
    notes: 'Original reusable procedural GLB archetype of an early-20th-century Korean octagonal heritage lighthouse and coastal stone park, generated by scripts/gen-reusable-kr-lighthouses.mjs. Features a deep dressed granite masonry cliff skirt down to -6.0 m, 3-tier stepped octagonal granite plinth with entrance stairs and arched portal doorway, cream-white octagonal tower (16.5 m total height) with horizontal stringcourse molding bands, corbeled observation balcony with wrought-iron railing, faceted glass lantern house with warm emissive beacon glow, verdigris bronze-green domed roof, low stone heritage wall, coastal Korean stone lantern, granite benches, and coastal Korean red pines. Shared across real coastal lighthouse placements in scripts/regional-landmarks/reusable/lighthouses.json (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// 23 Real Korean Coastal Lighthouse Sites (East, South, West, Jeju, Ulleung, Dokdo)
// ============================================================================
const LIGHTHOUSE_SITES = [
  {
    id: 'ulsan-ganjeolgot-lighthouse',
    name: '울산 간절곶 등대',
    enName: 'Ulsan Ganjeolgot Lighthouse',
    gu: '울산 울주군',
    enGu: 'Ulju, Ulsan',
    lat: 35.35878,
    lon: 129.36072,
    variant: 'white',
    ry: 1.25,
    scale: 1.05,
    exclusionRadius: 17,
  },
  {
    id: 'ulsan-ulgi-lighthouse',
    name: '울산 울기등대',
    enName: 'Ulsan Ulgi Lighthouse',
    gu: '울산 동구',
    enGu: 'Dong-gu, Ulsan',
    lat: 35.49456,
    lon: 129.44042,
    variant: 'octagonal',
    ry: 1.40,
    scale: 1.02,
    exclusionRadius: 16,
  },
  {
    id: 'gangneung-jumunjin-lighthouse',
    name: '강릉 주문진등대',
    enName: 'Gangneung Jumunjin Lighthouse',
    gu: '강원 강릉시',
    enGu: 'Gangneung, Gangwon',
    lat: 37.89983,
    lon: 128.83125,
    variant: 'white',
    ry: 1.10,
    scale: 0.94,
    exclusionRadius: 16,
  },
  {
    id: 'donghae-mukho-lighthouse',
    name: '동해 묵호등대',
    enName: 'Donghae Mukho Lighthouse',
    gu: '강원 동해시',
    enGu: 'Donghae, Gangwon',
    lat: 37.55403,
    lon: 129.11906,
    variant: 'white',
    ry: 1.35,
    scale: 1.08,
    exclusionRadius: 17,
  },
  {
    id: 'yeongdeok-changpomal-lighthouse',
    name: '영덕 창포말등대',
    enName: 'Yeongdeok Changpomal Lighthouse',
    gu: '경북 영덕군',
    enGu: 'Yeongdeok, Gyeongbuk',
    lat: 36.40300,
    lon: 129.42191,
    variant: 'white',
    ry: 1.45,
    scale: 1.00,
    exclusionRadius: 16,
  },
  {
    id: 'busan-yeongdo-lighthouse',
    name: '부산 영도등대',
    enName: 'Busan Yeongdo Lighthouse',
    gu: '부산 영도구',
    enGu: 'Yeongdo-gu, Busan',
    lat: 35.05089,
    lon: 129.08958,
    variant: 'white',
    ry: 0.25,
    scale: 1.12,
    exclusionRadius: 18,
  },
  {
    id: 'busan-cheongsapo-lighthouse',
    name: '부산 청사포 방파제등대',
    enName: 'Busan Cheongsapo Breakwater Lighthouse',
    gu: '부산 해운대구',
    enGu: 'Haeundae-gu, Busan',
    lat: 35.16047,
    lon: 129.19311,
    variant: 'red',
    ry: 0.85,
    scale: 0.96,
    exclusionRadius: 14,
  },
  {
    id: 'busan-songjeong-lighthouse',
    name: '부산 송정항 방파제등대',
    enName: 'Busan Songjeong Harbor Breakwater Lighthouse',
    gu: '부산 해운대구',
    enGu: 'Haeundae-gu, Busan',
    lat: 35.17916,
    lon: 129.20568,
    variant: 'red',
    ry: 1.15,
    scale: 0.90,
    exclusionRadius: 14,
  },
  {
    id: 'geoje-jisimdo-lighthouse',
    name: '거제 지심도 등대',
    enName: 'Geoje Jisimdo Lighthouse',
    gu: '경남 거제시',
    enGu: 'Geoje, Gyeongnam',
    lat: 34.81579,
    lon: 128.75032,
    variant: 'octagonal',
    ry: 0.40,
    scale: 0.92,
    exclusionRadius: 16,
  },
  {
    id: 'tongyeong-somaemuldo-lighthouse',
    name: '통영 소매물도 등대',
    enName: 'Tongyeong Somaemuldo Lighthouse',
    gu: '경남 통영시',
    enGu: 'Tongyeong, Gyeongnam',
    lat: 34.61977,
    lon: 128.54809,
    variant: 'white',
    ry: 0.15,
    scale: 0.96,
    exclusionRadius: 16,
  },
  {
    id: 'mokpo-mokpogu-lighthouse',
    name: '해남 목포구등대',
    enName: 'Haenam Mokpogu Lighthouse',
    gu: '전남 해남군',
    enGu: 'Haenam, Jeonnam',
    lat: 34.76251,
    lon: 126.32053,
    variant: 'octagonal',
    ry: -1.20,
    scale: 0.95,
    exclusionRadius: 16,
  },
  {
    id: 'goheung-sorokdo-lighthouse',
    name: '고흥 소록도 등대',
    enName: 'Goheung Sorokdo Lighthouse',
    gu: '전남 고흥군',
    enGu: 'Goheung, Jeonnam',
    lat: 34.50328,
    lon: 127.11363,
    variant: 'white',
    ry: -0.45,
    scale: 0.90,
    exclusionRadius: 15,
  },
  {
    id: 'yeonggwang-beopseongpo-lighthouse',
    name: '영광 법성포 방파제등대',
    enName: 'Yeonggwang Beopseongpo Breakwater Lighthouse',
    gu: '전남 영광군',
    enGu: 'Yeonggwang, Jeonnam',
    lat: 35.35728,
    lon: 126.43155,
    variant: 'red',
    ry: -1.45,
    scale: 0.88,
    exclusionRadius: 14,
  },
  {
    id: 'buan-wido-lighthouse',
    name: '부안 위도 등대',
    enName: 'Buan Wido Lighthouse',
    gu: '전북 부안군',
    enGu: 'Buan, Jeonbuk',
    lat: 35.60930,
    lon: 126.26607,
    variant: 'white',
    ry: -1.75,
    scale: 0.95,
    exclusionRadius: 16,
  },
  {
    id: 'taean-ongdo-lighthouse',
    name: '태안 옹도 등대',
    enName: 'Taean Ongdo Lighthouse',
    gu: '충남 태안군',
    enGu: 'Taean, Chungnam',
    lat: 36.64761,
    lon: 126.00806,
    variant: 'octagonal',
    ry: -1.60,
    scale: 0.94,
    exclusionRadius: 16,
  },
  {
    id: 'boryeong-daecheon-lighthouse',
    name: '보령 대천항 방파제등대',
    enName: 'Boryeong Daecheon Harbor Breakwater Lighthouse',
    gu: '충남 보령시',
    enGu: 'Boryeong, Chungnam',
    lat: 36.32756,
    lon: 126.50614,
    variant: 'red',
    ry: -1.85,
    scale: 1.02,
    exclusionRadius: 15,
  },
  {
    id: 'incheon-wolmido-lighthouse',
    name: '인천 월미도 방파제등대',
    enName: 'Incheon Wolmido Breakwater Lighthouse',
    gu: '인천 중구',
    enGu: 'Jung-gu, Incheon',
    lat: 37.47450,
    lon: 126.59578,
    variant: 'red',
    ry: -1.30,
    scale: 1.04,
    exclusionRadius: 15,
  },
  {
    id: 'jeju-seopjikoji-lighthouse',
    name: '제주 섭지코지 방두포등대',
    enName: 'Jeju Seopjikoji Bangdupo Lighthouse',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.42372,
    lon: 126.93025,
    variant: 'white',
    ry: 1.15,
    scale: 0.92,
    exclusionRadius: 16,
  },
  {
    id: 'jeju-sarabong-lighthouse',
    name: '제주 사라봉 산지등대',
    enName: 'Jeju Sarabong Sanji Lighthouse',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.51972,
    lon: 126.54417,
    variant: 'octagonal',
    ry: 3.05,
    scale: 1.06,
    exclusionRadius: 17,
  },
  {
    id: 'seogwipo-seongsan-lighthouse',
    name: '서귀포 성산포항 방파제등대',
    enName: 'Seogwipo Seongsanpo Breakwater Lighthouse',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.47306,
    lon: 126.93472,
    variant: 'red',
    ry: 1.65,
    scale: 0.98,
    exclusionRadius: 15,
  },
  {
    id: 'ulleung-dodong-lighthouse',
    name: '울릉 도동 행남등대',
    enName: 'Ulleung Dodong Haengnam Lighthouse',
    gu: '경북 울릉군',
    enGu: 'Ulleung, Gyeongbuk',
    lat: 37.48511,
    lon: 130.91822,
    variant: 'octagonal',
    ry: 0.95,
    scale: 1.00,
    exclusionRadius: 16,
  },
  {
    id: 'ulleung-dokdo-lighthouse',
    name: '울릉 독도등대',
    enName: 'Ulleung Dokdo Lighthouse',
    gu: '경북 울릉군',
    enGu: 'Ulleung, Gyeongbuk',
    lat: 37.23988,
    lon: 131.87018,
    variant: 'white',
    ry: 0.55,
    scale: 0.88,
    exclusionRadius: 16,
  },
  {
    id: 'pohang-guryongpo-lighthouse',
    name: '포항 구룡포항 방파제등대',
    enName: 'Pohang Guryongpo Harbor Breakwater Lighthouse',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 35.98889,
    lon: 129.55889,
    variant: 'red',
    ry: 1.50,
    scale: 1.05,
    exclusionRadius: 15,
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

async function main() {
  // Step 1: Build the 3 reusable coastal lighthouse GLB archetypes.
  const built = [
    await buildWhiteLighthouse(),
    await buildRedLighthouse(),
    await buildOctagonalLighthouse(),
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
      `[LH-GLB] ${a.id}: tris=${a.stats.triangles}, bytes=${a.stats.bytes} (${(a.stats.bytes / 1024).toFixed(1)} KB), `
      + `draws=${a.stats.drawCalls}, minY=${round2(a.stats.minY)}, maxY=${round2(a.stats.maxY)}, `
      + `span=${round2(a.stats.spanX)}x${round2(a.stats.spanZ)}m`
    );
  }

  // Step 3: Validate uniqueness and >= 250 m clearance against existing world-static.json heroLandmarks.
  const ws = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/world-static.json'), 'utf8'));
  const existingIds = new Set(ws.heroLandmarks.map(h => h.id));
  const existingNames = new Set(ws.heroLandmarks.map(h => h.name));
  const existingXZ = ws.heroLandmarks.map(h => ({ id: h.id, name: h.name, xz: latLonToXZ(h.lat, h.lon, REPO_ROOT) }));

  const seenIds = new Set();
  const seenNames = new Set();
  const seenEnNames = new Set();
  const siteXZ = LIGHTHOUSE_SITES.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));

  for (let i = 0; i < LIGHTHOUSE_SITES.length; i++) {
    const s = LIGHTHOUSE_SITES[i];
    if (seenIds.has(s.id) || existingIds.has(s.id)) {
      throw new Error(`Duplicate lighthouse id: ${s.id}`);
    }
    if (seenNames.has(s.name) || existingNames.has(s.name)) {
      throw new Error(`Duplicate lighthouse Korean name: ${s.name}`);
    }
    if (seenEnNames.has(s.enName)) {
      throw new Error(`Duplicate lighthouse English name: ${s.enName}`);
    }
    seenIds.add(s.id);
    seenNames.add(s.name);
    seenEnNames.add(s.enName);

    const [x, z] = siteXZ[i];
    for (const ex of existingXZ) {
      const d = Math.hypot(x - ex.xz[0], z - ex.xz[1]);
      if (d < MIN_CLEARANCE_M) {
        throw new Error(`${s.id} is only ${d.toFixed(1)} m from existing landmark ${ex.id} (< ${MIN_CLEARANCE_M} m)`);
      }
    }
    for (let j = i + 1; j < LIGHTHOUSE_SITES.length; j++) {
      const d = Math.hypot(x - siteXZ[j][0], z - siteXZ[j][1]);
      if (d < MIN_CLEARANCE_M) {
        throw new Error(`${s.id} is only ${d.toFixed(1)} m from ${LIGHTHOUSE_SITES[j].id} (< ${MIN_CLEARANCE_M} m)`);
      }
    }
  }

  // Step 4: Sample real Terrarium DEM elevation for all coastal lighthouse sites.
  const demVals = sampleDemPoints(siteXZ, DEM_CACHE_DIR);
  const combinedI18n = {};
  const landmarks = [];

  for (let i = 0; i < LIGHTHOUSE_SITES.length; i++) {
    const s = LIGHTHOUSE_SITES[i];
    const arch = byVariant[s.variant];
    if (!arch) throw new Error(`Unknown variant "${s.variant}" for ${s.id}`);
    const demY = demVals[i];
    if (!Number.isFinite(demY)) {
      throw new Error(`Failed to sample Terrarium DEM elevation for ${s.id} (${s.lat}, ${s.lon})`);
    }
    const scaledH = round2(arch.stats.maxY * s.scale);
    const halfDiag = (Math.hypot(arch.stats.spanX, arch.stats.spanZ) / 2) * s.scale;
    const metaR = Math.ceil(halfDiag) + 2;
    const treeClearR = Math.ceil(halfDiag + 3);
    const coll = scaleColl(arch.baseColl, s.scale);

    combinedI18n[s.name] = s.enName;
    combinedI18n[s.gu] = s.enGu;

    landmarks.push({
      variant: s.variant,
      hero: {
        id: s.id,
        name: s.name,
        gu: s.gu,
        lat: s.lat,
        lon: s.lon,
        h: scaledH,
        exclusionRadius: s.exclusionRadius,
        kr: 1,
        est: 1,
      },
      demY: round2(demY),
      meta: {
        id: s.id,
        r: metaR,
        far: false,
        near: 1600,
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
      treeClear: [s.lat, s.lon, treeClearR, `지방 랜드마크 ${s.name}`],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/lighthouses.json');
  const catalogDoc = {
    batch: 'reusable-kr-lighthouses',
    reusable: true,
    testFile: 'tests/reusable-kr-lighthouses.mjs',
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
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');
  console.log(`[LH-CAT] Wrote ${landmarks.length} lighthouse placements -> ${path.relative(REPO_ROOT, catalogPath)}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
