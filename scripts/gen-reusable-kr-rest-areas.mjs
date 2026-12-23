// Procedural generator for 3 reusable Korean Expressway Rest Area (고속도로 휴게소)
// archetype GLBs and a declarative placement catalog across 24 iconic nationwide corridors.
//
// Builds:
//   1. public/models/heroes/shared-kr-rest-modern.glb  (height ~11.5 m, ~52 x 28 m, ~55-85 KB, 2 draw calls)
//   2. public/models/heroes/shared-kr-rest-scenic.glb  (height ~11.0 m, ~50 x 30 m, ~55-85 KB, 2 draw calls)
//   3. public/models/heroes/shared-kr-rest-hanok.glb   (height ~12.0 m, ~48 x 28 m, ~55-85 KB, 2 draw calls)
//   4. contributions/assets/shared-kr-rest-{modern,scenic,hanok}.json (CC-BY-SA-4.0)
//   5. scripts/regional-landmarks/reusable/rest-areas.json (24 nationwide expressway rest areas)
//
// Run: TERRARIUM_CACHE=/tmp/terrarium_rest_areas node scripts/gen-reusable-kr-rest-areas.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BUCKET,
  PALETTE,
  createHeritageBuilder,
  exportHeritageGlb,
  hexToLinear,
  normalizeVec3,
  addBox,
  addPillar,
  addTaperedBox,
  addBlob,
  addPaljakRoof,
  addOctagonalRoof,
  addTerrainPlinthSkirt,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE_DIR = process.env.TERRARIUM_CACHE || '/tmp/terrarium_rest_areas';
const MIN_CLEARANCE_M = 250;
const DEM_BATCH_SIZE = 6;

const round2 = v => Math.round(v * 100) / 100;
const round3 = v => Math.round(v * 1000) / 1000;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.425 && lat < 37.705 && lon > 126.76 && lon < 127.19;
}

// ============================================================================
// Compact Shared Geometry Helpers (Strict 2 draw calls: BUCKET.MATTE + BUCKET.GLOW)
// ============================================================================

function addSmoothLathe(b, { cx = 0, cz = 0, rings, sides = 8, angleOff = 0, bucket = 0, capTop = false } = {}) {
  const n = Math.max(4, Math.round(sides));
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

// Shared-vertex smooth curved roof surface grid (ultra-lean bytes + silky aerodynamic curvature).
function addCurvedGridSurface(b, xs, zs, yFn, hexFn, flip = false, bucket = 0) {
  const nx = xs.length;
  const nz = zs.length;
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const x = xs[ix];
      const z = zs[iz];
      const y = yFn(x, z);
      const xL = xs[Math.max(0, ix - 1)], xR = xs[Math.min(nx - 1, ix + 1)];
      const zB = zs[Math.max(0, iz - 1)], zF = zs[Math.min(nz - 1, iz + 1)];
      const dydx = xR > xL ? (yFn(xR, z) - yFn(xL, z)) / (xR - xL) : 0;
      const dydz = zF > zB ? (yFn(x, zF) - yFn(x, zB)) / (zF - zB) : 0;
      const n = normalizeVec3(flip ? [dydx, -1, dydz] : [-dydx, 1, -dydz]);
      const col = hexToLinear(hexFn(ix, iz));
      positions.push(x, y, z);
      normals.push(n[0], n[1], n[2]);
      colors.push(col[0], col[1], col[2]);
    }
  }
  for (let iz = 0; iz < nz - 1; iz++) {
    for (let ix = 0; ix < nx - 1; ix++) {
      const a = iz * nx + ix;
      const c = iz * nx + ix + 1;
      const d = (iz + 1) * nx + ix;
      const e = (iz + 1) * nx + ix + 1;
      if (flip) {
        indices.push(a, c, e, a, e, d);
      } else {
        indices.push(a, d, e, a, e, c);
      }
    }
  }
  b.pushIndexedMesh(bucket, positions, normals, colors, indices);
}

// Lean 3-sided prism strut (6 tris / 12 verts).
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

// Lean Korean Red Pine (sculpted leaning reddish trunk + 3 tiered needle pads).
function addLeanPine(b, { x = 0, z = 0, y = 0, scale = 1.0, leanX = 0.42, leanZ = -0.18, seed = 1 } = {}) {
  const s = scale;
  addTriStrut(b, [x, y - 0.08 * s, z], [x + leanX * 0.65 * s, y + 2.3 * s, z + leanZ * 0.65 * s], 0.20 * s, PALETTE.pineBarkBase, 0);
  addTriStrut(b, [x + leanX * 0.65 * s, y + 2.3 * s, z + leanZ * 0.65 * s], [x + leanX * s, y + 4.2 * s, z + leanZ * s], 0.12 * s, PALETTE.pineBarkTop, 0);
  const pads = [
    { dx: leanX * 0.9 - 0.75, dy: 3.0, dz: leanZ * 0.9 + 0.45, rx: 1.55, ry: 0.52, rz: 1.38 },
    { dx: leanX * 1.1 + 0.82, dy: 3.55, dz: leanZ * 1.1 - 0.38, rx: 1.48, ry: 0.50, rz: 1.32 },
    { dx: leanX * 1.0, dy: 4.35, dz: leanZ * 1.0, rx: 1.38, ry: 0.52, rz: 1.28 },
  ];
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    addBlob(b, {
      x: x + p.dx * s, y: y + p.dy * s, z: z + p.dz * s,
      rx: p.rx * s, ry: p.ry * s, rz: p.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.16, sub: 0, flattenBottom: 0.60, seed: seed + i * 29,
    });
  }
}

// Lean Korean Zelkova Park Tree (flared trunk + broad multi-lobe umbrella crown).
function addLeanZelkova(b, { x = 0, z = 0, y = 0, scale = 1.0, seed = 1 } = {}) {
  const s = scale;
  addSmoothLathe(b, {
    cx: x, cz: z, sides: 5, capTop: false,
    rings: [
      { y: y - 0.08 * s, r: 0.34 * s, hex: '#494037' },
      { y: y + 1.35 * s, r: 0.22 * s, hex: '#5e5347' },
      { y: y + 2.85 * s, r: 0.18 * s, hex: '#685c4f' },
    ],
  });
  const lobes = [
    { dx: 0, dy: 4.65, dz: 0, rx: 2.15, ry: 1.35, rz: 2.05 },
    { dx: -1.18, dy: 3.85, dz: 0.62, rx: 1.52, ry: 0.98, rz: 1.45 },
    { dx: 1.18, dy: 3.92, dz: -0.55, rx: 1.52, ry: 0.98, rz: 1.45 },
  ];
  for (let i = 0; i < lobes.length; i++) {
    const l = lobes[i];
    addBlob(b, {
      x: x + l.dx * s, y: y + l.dy * s, z: z + l.dz * s,
      rx: l.rx * s, ry: l.ry * s, rz: l.rz * s,
      shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
      jit: 0.15, sub: 0, flattenBottom: 0.70, seed: seed + i * 37,
    });
  }
}

// Lean Korean Scenic Autumn Maple Tree (warm crimson-scarlet layered crown).
function addLeanMaple(b, { x = 0, z = 0, y = 0, scale = 1.0, seed = 1 } = {}) {
  const s = scale;
  addSmoothLathe(b, {
    cx: x, cz: z, sides: 5, capTop: false,
    rings: [
      { y: y - 0.08 * s, r: 0.24 * s, hex: '#4b3c33' },
      { y: y + 1.4 * s, r: 0.16 * s, hex: '#5c4b40' },
      { y: y + 2.6 * s, r: 0.12 * s, hex: '#655246' },
    ],
  });
  const lobes = [
    { dx: 0, dy: 4.05, dz: 0, rx: 1.75, ry: 1.05, rz: 1.70 },
    { dx: -0.95, dy: 3.25, dz: 0.50, rx: 1.32, ry: 0.78, rz: 1.25 },
    { dx: 0.98, dy: 3.35, dz: -0.45, rx: 1.28, ry: 0.75, rz: 1.22 },
  ];
  for (let i = 0; i < lobes.length; i++) {
    const l = lobes[i];
    addBlob(b, {
      x: x + l.dx * s, y: y + l.dy * s, z: z + l.dz * s,
      rx: l.rx * s, ry: l.ry * s, rz: l.rz * s,
      shadeHex: '#7d2219', midHex: '#bc3b25', sunHex: '#e66c33',
      jit: 0.16, sub: 0, flattenBottom: 0.66, seed: seed + i * 41,
    });
  }
}

// Lean rotated park bench ('timber' or 'granite').
function addLeanBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.0, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const c = Math.cos(ry), s = Math.sin(ry);
  const xf = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  const boxL = (lx0, lx1, ly0, ly1, lz0, lz1, hex, top = true) => {
    const p00 = xf(lx0, ly0, lz1), p10 = xf(lx1, ly0, lz1), p11 = xf(lx1, ly1, lz1), p01 = xf(lx0, ly1, lz1);
    const q00 = xf(lx1, ly0, lz0), q10 = xf(lx0, ly0, lz0), q11 = xf(lx0, ly1, lz0), q01 = xf(lx1, ly1, lz0);
    b.pushQuad(0, p00, p10, p11, p01, hex);
    b.pushQuad(0, q00, q10, q11, q01, hex);
    b.pushQuad(0, p10, q00, q01, p11, hex);
    b.pushQuad(0, q10, p00, p01, q11, hex);
    if (top) b.pushQuad(0, p01, p11, q01, q11, hex);
  };
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * (hl * 0.66);
      boxL(lx - 0.14, lx + 0.14, y, y + 0.38, -0.22, 0.22, '#948e84', false);
    }
    boxL(-hl, hl, y + 0.38, y + 0.48, -0.28, 0.28, '#bcb6aa', true);
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * (hl * 0.72);
    boxL(lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, '#36383c', false);
  }
  boxL(-hl, hl, y + 0.44, y + 0.50, -0.22, 0.22, PALETTE.cedarLight, true);
  boxL(-hl, hl, y + 0.62, y + 0.82, -0.31, -0.23, PALETTE.cedarDark, true);
}

// Lean wooden highway rest-area picnic table with unified leg trestles and optional parasol.
function addPicnicTable(b, { x = 0, z = 0, y = 0, withParasol = false, parasolHex = '#2f6d5a' } = {}) {
  addBox(b, x - 0.95, x + 0.95, y + 0.70, y + 0.78, z - 0.44, z + 0.44, '#a67243', 0, { bottom: false });
  addPillar(b, x - 0.68, x - 0.54, y, y + 0.70, z - 0.80, z + 0.80, '#5a4332', 0);
  addPillar(b, x + 0.54, x + 0.68, y, y + 0.70, z - 0.80, z + 0.80, '#5a4332', 0);
  for (const sz of [-0.74, 0.74]) {
    addBox(b, x - 0.95, x + 0.95, y + 0.40, y + 0.47, z + sz - 0.15, z + sz + 0.15, '#916036', 0, { bottom: false });
  }
  if (withParasol) {
    addTriStrut(b, [x, y + 0.78, z], [x, y + 2.55, z], 0.045, '#464a50', 0);
    addSmoothLathe(b, {
      cx: x, cz: z, sides: 6, capTop: true,
      rings: [
        { y: y + 2.18, r: 1.50, hex: parasolHex },
        { y: y + 2.68, r: 0.12, hex: '#d8d2c6' },
      ],
    });
  }
}

// Lean Korean hexagonal stone lantern (seokdeung).
function addLeanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.90 } = {}) {
  const s = scale;
  addBox(b, x - 0.42 * s, x + 0.42 * s, y, y + 0.22 * s, z - 0.42 * s, z + 0.42 * s, '#9c968b', 0, { bottom: false });
  addSmoothLathe(b, {
    cx: x, cz: z, sides: 6, capTop: true,
    rings: [
      { y: y + 0.22 * s, r: 0.36 * s, hex: '#ada79c' },
      { y: y + 0.52 * s, r: 0.17 * s, hex: '#b4aea2' },
      { y: y + 1.46 * s, r: 0.15 * s, hex: '#b6b0a5' },
      { y: y + 1.70 * s, r: 0.38 * s, hex: '#aca69b' },
    ],
  });
  addSmoothLathe(b, {
    cx: x, cz: z, sides: 6, bucket: BUCKET.GLOW, capTop: false,
    rings: [
      { y: y + 1.70 * s, r: 0.24 * s, hex: PALETTE.glowWarm },
      { y: y + 2.22 * s, r: 0.24 * s, hex: PALETTE.glowWarm },
    ],
  });
  addSmoothLathe(b, {
    cx: x, cz: z, sides: 6, capTop: true,
    rings: [
      { y: y + 2.22 * s, r: 0.30 * s, hex: '#a8a296' },
      { y: y + 2.30 * s, r: 0.54 * s, hex: '#bab4a8' },
      { y: y + 2.58 * s, r: 0.14 * s, hex: '#b4aea2' },
      { y: y + 2.80 * s, r: 0.02 * s, hex: '#c0bab0' },
    ],
  });
}

// Architectural bollard lamp (strictly matte + glow).
function addPlazaBollard(b, { x, z, y = 0, h = 1.05, postHex = '#383d44', glowHex = '#fce29c' } = {}) {
  addPillar(b, x - 0.12, x + 0.12, y, y + h * 0.68, z - 0.12, z + 0.12, postHex, 0);
  addBox(b, x - 0.11, x + 0.11, y + h * 0.68, y + h * 0.96, z - 0.11, z + 0.11, glowHex, BUCKET.GLOW, { bottom: false });
}

// Stepped granite stairs along +Z.
function addFrontStairs(b, { x0, x1, zTop, zBot, yBot, yTop, steps = 3, stepHex = '#ccc6ba', riserHex = '#a8a296', cheekHex = '#b8b2a6' } = {}) {
  const n = Math.max(2, steps);
  const dy = (yTop - yBot) / n;
  const dz = (zBot - zTop) / n;
  for (let i = 0; i < n; i++) {
    const sy1 = yTop - i * dy;
    const sz0 = zTop + i * dz;
    const sz1 = zTop + (i + 1) * dz;
    addBox(b, x0, x1, yBot, sy1, sz0, sz1, i % 2 === 0 ? stepHex : riserHex, 0, { bottom: false });
  }
  const cw = 0.42;
  addBox(b, x0 - cw, x0, yBot, yTop + 0.22, zTop, zBot + 0.16, cheekHex, 0, { bottom: false });
  addBox(b, x1, x1 + cw, yBot, yTop + 0.22, zTop, zBot + 0.16, cheekHex, 0, { bottom: false });
}

// Lean outdoor Korean rest-area snack booth (호두과자, 어묵, 소떡소떡 부스) with awning and glowing menu strip.
function addSnackBooth(b, { x0, x1, z0, z1, y0, awningHex = '#b8422e', glowHex = '#fde5a2' } = {}) {
  const bh = 2.75;
  addBox(b, x0, x1, y0, y0 + bh, z0, z1, '#e8e2d7', 0, { bottom: false });
  // Front counter wood panel + crisp serving shelf ledge (top + front face).
  b.pushQuad(0, [x0, y0, z1 + 0.02], [x1, y0, z1 + 0.02], [x1, y0 + 0.96, z1 + 0.02], [x0, y0 + 0.96, z1 + 0.02], '#7a573a');
  b.pushQuad(0, [x0 - 0.06, y0 + 1.04, z1 + 0.34], [x1 + 0.06, y0 + 1.04, z1 + 0.34], [x1 + 0.06, y0 + 1.04, z1], [x0 - 0.06, y0 + 1.04, z1], '#a67444');
  b.pushQuad(0, [x0 - 0.06, y0 + 0.94, z1 + 0.34], [x1 + 0.06, y0 + 0.94, z1 + 0.34], [x1 + 0.06, y0 + 1.04, z1 + 0.34], [x0 - 0.06, y0 + 1.04, z1 + 0.34], '#875c35');
  // Warm glowing serving window & menu header strip.
  b.pushQuad(BUCKET.GLOW, [x0 + 0.24, y0 + 1.12, z1 + 0.03], [x1 - 0.24, y0 + 1.12, z1 + 0.03], [x1 - 0.24, y0 + 2.15, z1 + 0.03], [x0 + 0.24, y0 + 2.15, z1 + 0.03], glowHex);
  // Sloped front awning canopy + crisp valance.
  b.pushQuad(0, [x0 - 0.14, y0 + 2.26, z1 + 0.96], [x1 + 0.14, y0 + 2.26, z1 + 0.96], [x1 + 0.14, y0 + 2.66, z1 + 0.04], [x0 - 0.14, y0 + 2.66, z1 + 0.04], awningHex);
  b.pushQuad(0, [x0 - 0.14, y0 + 2.10, z1 + 0.96], [x1 + 0.14, y0 + 2.10, z1 + 0.96], [x1 + 0.14, y0 + 2.26, z1 + 0.96], [x0 - 0.14, y0 + 2.26, z1 + 0.96], '#f2ede4');
}

// ============================================================================
// Archetype 1: Korean Modern Large Expressway Rest Area
// (shared-kr-rest-modern.glb, height ~11.5 m, ~52 x 28 m, ~55-85 KB, 2 draw calls)
// ============================================================================
async function buildModernRestArea() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.56, metal: 0.16 },
    emissive: [0.92, 0.74, 0.42],
    seed: 4101,
  });

  // Plaza deck at Y0 = 1.5 m (matches yOff: -1.5); deep concrete skirt down to minY = -5.0 m.
  // With x0 = -25.6, x1 = 25.6, z0 = -13.6, z1 = 13.6, batter = 0.40 => exact 52.0 x 28.0 m footprint.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -25.6, x1: 25.6, z0: -13.6, z1: 13.6,
    topY: Y0, skirtDepth: 6.5,
    topHex: '#c6c9ce', sideHex: '#737982', copingHex: '#aab0b8',
    batter: 0.40, courses: 1,
  });

  // 1) Ground zoning surfaces: warm plaza stone (west/center) & asphalt fuel-station forecourt (east).
  b.pushQuad(0, [-24.6, Y0 + 0.03, 12.8], [10.6, Y0 + 0.03, 12.8], [10.6, Y0 + 0.03, 2.2], [-24.6, Y0 + 0.03, 2.2], '#d6d2c9');
  b.pushQuad(0, [-4.2, Y0 + 0.05, 12.6], [3.2, Y0 + 0.05, 12.6], [3.2, Y0 + 0.05, 2.0], [-4.2, Y0 + 0.05, 2.0], '#e1ddd4');
  // Fuel bay asphalt apron + driving lane markings.
  b.pushQuad(0, [11.2, Y0 + 0.03, 12.8], [24.8, Y0 + 0.03, 12.8], [24.8, Y0 + 0.03, -12.6], [11.2, Y0 + 0.03, -12.6], '#494f58');
  for (const lx of [12.0, 18.2, 24.2]) {
    b.pushQuad(0, [lx - 0.08, Y0 + 0.05, 11.8], [lx + 0.08, Y0 + 0.05, 11.8], [lx + 0.08, Y0 + 0.05, -11.6], [lx - 0.08, Y0 + 0.05, -11.6], '#d8dce0');
  }

  // 2) Sweeping Contemporary Steel-and-Glass Rest Area Main Building (x = -23.2..9.6, z = -12.0..-1.6).
  const YP = Y0 + 0.35; // 1.85 m raised entrance apron
  addBox(b, -23.6, 10.0, Y0, YP, -12.2, 2.4, '#b8bec5', 0, { bottom: false });

  // Core main hall mass (ivory-aluminum cladding + dark slate base band).
  addBox(b, -22.8, 9.2, YP, YP + 5.65, -11.6, -1.6, '#dfe2e6', 0, { bottom: false });
  addBox(b, -23.0, 9.4, YP, YP + 0.72, -11.8, -1.4, '#5a636e', 0, { top: false, bottom: false });
  for (const fx of [-20.8, -17.2, -14.2, 5.2, 8.2]) {
    addPillar(b, fx - 0.14, fx + 0.14, YP + 0.72, YP + 5.65, -1.62, -1.30, '#8d96a1', 0);
  }

  // Bright warm food-court atrium glass curtain wall (front +Z and rear -Z clerestory).
  b.pushQuad(0, [-13.2, YP + 0.05, -1.55], [3.6, YP + 0.05, -1.55], [3.6, YP + 6.45, -1.55], [-13.2, YP + 6.45, -1.55], '#2f4556');
  b.pushQuad(BUCKET.GLOW, [-12.7, YP + 0.35, -1.49], [3.1, YP + 0.35, -1.49], [3.1, YP + 6.10, -1.49], [-12.7, YP + 6.10, -1.49], '#fce4a6');
  for (const mx of [-9.0, -4.8, -0.6]) {
    addPillar(b, mx - 0.08, mx + 0.08, YP + 0.05, YP + 6.45, -1.58, -1.36, '#39414a', 0);
  }
  addBox(b, -13.2, 3.6, YP + 3.05, YP + 3.30, -1.60, -1.30, '#3e4752', 0, { bottom: false });
  // Central glazed entrance vestibule box + highway rest-area architectural portal trim.
  addBox(b, -4.6, 0.2, YP, YP + 3.35, -1.5, 0.45, '#46515e', 0, { bottom: false });
  b.pushQuad(BUCKET.GLOW, [-4.1, YP + 0.15, 0.48], [-0.3, YP + 0.15, 0.48], [-0.3, YP + 2.75, 0.48], [-4.1, YP + 2.75, 0.48], '#ffebb8');
  addBox(b, -4.9, 0.5, YP + 3.15, YP + 3.72, -1.5, 0.95, '#2b6175', 0, { bottom: false });

  // Upper food-court clerestory skylight monitor + rear windows.
  addBox(b, -15.0, 4.8, YP + 5.65, YP + 7.45, -9.8, -2.4, '#cfd6de', 0, { bottom: false });
  b.pushQuad(BUCKET.GLOW, [-14.4, YP + 5.95, -2.35], [4.2, YP + 5.95, -2.35], [4.2, YP + 7.15, -2.35], [-14.4, YP + 7.15, -2.35], '#fbe2a0');
  b.pushQuad(BUCKET.GLOW, [7.6, YP + 3.6, -11.66], [-21.0, YP + 3.6, -11.66], [-21.0, YP + 5.1, -11.66], [7.6, YP + 5.1, -11.66], '#f5d892');

  // 3) Sweeping Curved Wing Roof + Wide Front Cantilevered Canopy (peaking cleanly at maxY = 11.5 m!).
  // Shared-vertex indexed surface for silky smooth curvature and minimal bytes.
  const rx0 = -24.2, rx1 = 10.4;
  const rzBack = -12.4, rzPeak = -4.2, rzFront = 3.6;
  const roofWaveY = (x, z) => {
    const ux = (x - (rx0 + rx1) * 0.5) / ((rx1 - rx0) * 0.5);
    const archX = Math.cos(ux * Math.PI * 0.5);
    if (z <= rzPeak) {
      const tz = (z - rzBack) / (rzPeak - rzBack);
      return 7.75 + 1.45 * tz + (2.30 * archX) * (0.42 + 0.58 * tz);
    }
    const tf = (z - rzPeak) / (rzFront - rzPeak);
    const crestY = 9.20 + 2.30 * archX; // 11.50 m at center (ux = 0)
    const frontY = 6.25 + 1.35 * archX; // 7.60 m at center front lip
    return crestY + (frontY - crestY) * Math.pow(tf, 1.15);
  };
  const roofThick = 0.42;
  const xsRoof = [];
  for (let i = 0; i <= 6; i++) xsRoof.push(rx0 + (i / 6) * (rx1 - rx0));
  const zsRoof = [rzBack, rzPeak, 0.0, rzFront];

  addCurvedGridSurface(b, xsRoof, zsRoof, roofWaveY, (ix, iz) => ((ix + iz) % 2 === 0 ? '#eef1f5' : '#e0e6ec'), false, 0);
  addCurvedGridSurface(b, xsRoof, zsRoof, (x, z) => roofWaveY(x, z) - roofThick, (_ix, iz) => (iz >= 1 ? '#c7ced6' : '#aeb6c0'), true, 0);

  // Curved navy-teal fascia along front cantilevered lip & back eaves + warm recessed soffit LED strip.
  for (let ix = 0; ix < xsRoof.length - 1; ix++) {
    const xa = xsRoof[ix], xb = xsRoof[ix + 1];
    const fy0 = roofWaveY(xa, rzFront), fy1 = roofWaveY(xb, rzFront);
    b.pushQuad(0, [xa, fy0 - roofThick, rzFront], [xb, fy1 - roofThick, rzFront], [xb, fy1, rzFront], [xa, fy0, rzFront], '#2b5870');
    const by0 = roofWaveY(xa, rzBack), by1 = roofWaveY(xb, rzBack);
    b.pushQuad(0, [xb, by1 - roofThick, rzBack], [xa, by0 - roofThick, rzBack], [xa, by0, rzBack], [xb, by1, rzBack], '#3e4c59');
    if (ix >= 1 && ix <= xsRoof.length - 3) {
      const gy0 = roofWaveY(xa, 1.8) - roofThick - 0.04;
      const gy1 = roofWaveY(xb, 1.8) - roofThick - 0.04;
      b.pushQuad(BUCKET.GLOW, [xa, gy0, 2.25], [xb, gy1, 2.25], [xb, gy1, 1.55], [xa, gy0, 1.55], '#fce5a8');
    }
  }
  for (const ex of [rx0, rx1]) {
    for (let iz = 0; iz < zsRoof.length - 1; iz++) {
      const za = zsRoof[iz], zb = zsRoof[iz + 1];
      const ya = roofWaveY(ex, za), yb = roofWaveY(ex, zb);
      if (ex === rx1) {
        b.pushQuad(0, [ex, yb - roofThick, zb], [ex, ya - roofThick, za], [ex, ya, za], [ex, yb, zb], '#2b5870');
      } else {
        b.pushQuad(0, [ex, ya - roofThick, za], [ex, yb - roofThick, zb], [ex, yb, zb], [ex, ya, za], '#2b5870');
      }
    }
  }

  // Sculpted Y-shaped structural steel canopy columns supporting the cantilevered veranda.
  for (const cx of [-21.0, -11.2, -1.2, 8.6]) {
    const yTop = roofWaveY(cx, 2.4) - roofThick;
    addTriStrut(b, [cx, YP, 2.0], [cx, YP + 3.0, 2.0], 0.22, '#515a66', 0);
    addTriStrut(b, [cx, YP + 2.9, 2.0], [cx - 0.90, yTop, 2.7], 0.14, '#697482', 0);
    addTriStrut(b, [cx, YP + 2.9, 2.0], [cx + 0.90, yTop, 2.7], 0.14, '#697482', 0);
  }

  // 4) Outdoor Korean Snack Stalls (호두과자, 어묵, 소떡소떡 부스) sheltered under the wide canopy.
  addSnackBooth(b, { x0: -21.8, x1: -17.4, z0: -1.4, z1: 0.75, y0: YP, awningHex: '#b84430' });
  addSnackBooth(b, { x0: -16.8, x1: -12.4, z0: -1.4, z1: 0.75, y0: YP, awningHex: '#cc8a28' });
  addSnackBooth(b, { x0: -11.6, x1: -7.2, z0: -1.4, z1: 0.75, y0: YP, awningHex: '#2f657a' });
  addSnackBooth(b, { x0: 3.4, x1: 7.8, z0: -1.4, z1: 0.75, y0: YP, awningHex: '#b84430' });

  // 5) Freestanding Side Fuel-Station Canopy (주유소 캐노피, brand-free clean highway livery, x = 12.2..24.4, z = -10.4..3.6).
  const fcY0 = Y0 + 4.95; // 6.45 m underside
  const fcY1 = Y0 + 6.05; // 7.55 m top
  addBox(b, 12.2, 24.4, fcY0, fcY1, -10.4, 3.6, '#eef1f5', 0, { bottom: true });
  // Brand-free highway emerald-green & amber trim bands around canopy fascia.
  addBox(b, 12.14, 24.46, fcY0 + 0.16, fcY0 + 0.54, -10.46, 3.66, '#2e7d5b', 0, { top: false, bottom: false });
  addBox(b, 12.14, 24.46, fcY0 + 0.54, fcY0 + 0.74, -10.46, 3.66, '#d99a32', 0, { top: false, bottom: false });
  // Warm underside canopy ceiling light panels.
  for (const fz of [-6.8, -0.4]) {
    b.pushQuad(BUCKET.GLOW, [13.5, fcY0 - 0.04, fz + 1.15], [23.1, fcY0 - 0.04, fz + 1.15], [23.1, fcY0 - 0.04, fz - 1.15], [13.5, fcY0 - 0.04, fz - 1.15], '#fff0c4');
  }
  // 2 fuel islands with steel columns, bumper curbs, and 4 stylized fuel dispensers.
  for (const ix of [15.4, 21.2]) {
    addBox(b, ix - 0.72, ix + 0.72, Y0, Y0 + 0.24, -8.6, 1.8, '#c8ccd2', 0, { bottom: false });
    addPillar(b, ix - 0.30, ix + 0.30, Y0 + 0.24, fcY0, -4.0, -3.4, '#d6dbe0', 0);
    for (const pz of [-6.8, -0.2]) {
      addBox(b, ix - 0.42, ix + 0.42, Y0 + 0.24, Y0 + 1.92, pz - 0.28, pz + 0.28, '#e5e8ec', 0, { bottom: false });
      addBox(b, ix - 0.44, ix + 0.44, Y0 + 1.72, Y0 + 2.00, pz - 0.30, pz + 0.30, '#2e7d5b', 0, { bottom: false });
      b.pushQuad(BUCKET.GLOW, [ix - 0.32, Y0 + 1.24, pz + 0.30], [ix + 0.32, Y0 + 1.24, pz + 0.30], [ix + 0.32, Y0 + 1.62, pz + 0.30], [ix - 0.32, Y0 + 1.62, pz + 0.30], '#fce7a8');
    }
  }
  // Compact fuel-station attendant office kiosk at rear of forecourt.
  addBox(b, 14.8, 21.8, Y0, Y0 + 3.0, -12.2, -10.8, '#dce0e6', 0, { bottom: false });
  b.pushQuad(BUCKET.GLOW, [15.5, Y0 + 1.0, -10.76], [21.1, Y0 + 1.0, -10.76], [21.1, Y0 + 2.4, -10.76], [15.5, Y0 + 2.4, -10.76], '#fbe4a8');

  // 6) Paved Outdoor Plaza: Wooden Picnic Tables, Benches, Bollards, & Planter Trees.
  addPicnicTable(b, { x: -16.8, z: 7.4, y: Y0, withParasol: true, parasolHex: '#2f6d5a' });
  addPicnicTable(b, { x: -11.4, z: 7.4, y: Y0, withParasol: false });
  addPicnicTable(b, { x: -16.8, z: 11.0, y: Y0, withParasol: false });
  addPicnicTable(b, { x: 5.2, z: 7.4, y: Y0, withParasol: true, parasolHex: '#b85335' });

  addLeanBench(b, { x: -6.4, z: 8.4, y: Y0, ry: Math.PI * 0.5, length: 2.2, style: 'timber' });
  addLeanBench(b, { x: 1.6, z: 8.4, y: Y0, ry: -Math.PI * 0.5, length: 2.2, style: 'timber' });

  for (const [bx, bz] of [[-5.0, 4.8], [2.4, 4.8], [-5.0, 11.8], [2.4, 11.8]]) {
    addPlazaBollard(b, { x: bx, z: bz, y: Y0, h: 1.05, postHex: '#3c434d', glowHex: '#fce29c' });
  }

  // Granite planter curbs + pine and zelkova trees framing the plaza.
  addBox(b, -24.6, -20.0, Y0, Y0 + 0.55, 5.2, 12.2, '#9a9f9e', 0, { bottom: false });
  b.pushQuad(0, [-24.2, Y0 + 0.57, 11.8], [-20.4, Y0 + 0.57, 11.8], [-20.4, Y0 + 0.57, 5.6], [-24.2, Y0 + 0.57, 5.6], '#4d6836');
  addBox(b, 7.6, 10.6, Y0, Y0 + 0.55, 5.2, 12.2, '#9a9f9e', 0, { bottom: false });
  b.pushQuad(0, [8.0, Y0 + 0.57, 11.8], [10.2, Y0 + 0.57, 11.8], [10.2, Y0 + 0.57, 5.6], [8.0, Y0 + 0.57, 5.6], '#4d6836');

  addLeanPine(b, { x: -22.2, z: 9.8, y: Y0 + 0.55, scale: 1.02, leanX: 0.42, leanZ: -0.18, seed: 401 });
  addLeanZelkova(b, { x: -22.0, z: 6.8, y: Y0 + 0.55, scale: 0.88, seed: 402 });
  addLeanZelkova(b, { x: 9.1, z: 10.2, y: Y0 + 0.55, scale: 0.92, seed: 403 });
  addLeanPine(b, { x: -23.2, z: -11.4, y: Y0, scale: 0.96, leanX: -0.32, leanZ: 0.20, seed: 404 });

  const outRel = 'models/heroes/shared-kr-rest-modern.glb';
  const stats = await exportHeritageGlb(b, {
    prefix: 'shared_kr_rest_modern',
    outPath: path.join(REPO_ROOT, 'public', outRel),
  });

  return {
    variant: 'modern',
    id: 'shared-kr-rest-modern',
    glb: outRel,
    nameKo: '한국 현대식 대형 고속도로 휴게소',
    nameEn: 'Korean Modern Large Expressway Rest Area Archetype',
    repOrigin: [127.1046, 37.2323],
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB archetype of a modern large Korean expressway rest area, generated by scripts/gen-reusable-kr-rest-areas.mjs. Features a deep concrete embankment skirt down to -5.0 m, sweeping curved steel-and-glass main hall peaking at 11.5 m (~52 x 28 m footprint) with bright warm-lit food-court atrium glass and clerestory monitor, wide cantilevered front canopy on Y-columns sheltering four outdoor Korean snack stalls with awnings and glowing menu boards, freestanding brand-free side fuel-station canopy with warm ceiling lights and pump islands, paved outdoor plaza with wooden picnic tables, parasols, benches, bollards, and pine and zelkova planter trees. Shared across nationwide expressway rest area placements in scripts/regional-landmarks/reusable/rest-areas.json (est, approxFacade, approxDims).',
    baseColl: [
      [-23.6, 10.0, -12.2, 2.4, 11.5],
      [12.2, 24.4, -10.5, 3.6, 7.6],
      [-24.6, -20.0, 5.2, 12.2, 5.8],
    ],
    stats,
  };
}

// ============================================================================
// Archetype 2: Korean Scenic Eco-Park Expressway Rest Area
// (shared-kr-rest-scenic.glb, height ~11.0 m, ~50 x 30 m, ~55-85 KB, 2 draw calls)
// ============================================================================
async function buildScenicRestArea() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.08 },
    emissive: [0.90, 0.72, 0.40],
    seed: 5202,
  });

  // Main eco-garden deck at Y0 = 1.5 m; deep hillside stacked-stone skirt down to minY = -5.0 m.
  // x0 = -24.55, x1 = 24.55, z0 = -14.55, z1 = 14.55, batter = 0.45 => exact 50.0 x 30.0 m footprint.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -24.55, x1: 24.55, z0: -14.55, z1: 14.55,
    topY: Y0, skirtDepth: 6.5,
    topHex: '#7d8a62', sideHex: '#6c685e', copingHex: '#aba497',
    batter: 0.45, courses: 1,
  });

  // 1) Landscaped Eco-Park Ground Zones: stone walkway apron, grassy park hillocks, & garden paths.
  b.pushQuad(0, [-23.6, Y0 + 0.03, 2.6], [12.0, Y0 + 0.03, 2.6], [12.0, Y0 + 0.03, -13.6], [-23.6, Y0 + 0.03, -13.6], '#cfc7b9');
  b.pushQuad(0, [-23.6, Y0 + 0.03, 13.8], [12.5, Y0 + 0.03, 13.8], [12.5, Y0 + 0.03, 2.6], [-23.6, Y0 + 0.03, 2.6], '#58723d');
  b.pushQuad(0, [-19.0, Y0 + 0.05, 12.8], [13.5, Y0 + 0.05, 12.8], [13.5, Y0 + 0.05, 10.6], [-19.0, Y0 + 0.05, 10.6], '#d4ccc0');
  b.pushQuad(0, [-5.4, Y0 + 0.05, 10.6], [-2.0, Y0 + 0.05, 10.6], [-2.0, Y0 + 0.05, 1.4], [-5.4, Y0 + 0.05, 1.4], '#d4ccc0');

  // 2) Warm Timber-and-Stone Eco Rest Area Main Hall (x = -21.2..10.6, z = -12.6..-1.0).
  const YP = Y0 + 0.55; // 2.05 m stone foundation terrace
  addBox(b, -21.8, 11.2, Y0, YP, -13.0, 1.2, '#a79f92', 0, { bottom: false });
  addFrontStairs(b, {
    x0: -6.2, x1: -1.2, zTop: 1.2, zBot: 2.8, yBot: Y0, yTop: YP,
    steps: 3, stepHex: '#d4ccc0', riserHex: '#9e978b', cheekHex: '#b3aba0',
  });

  // Stone masonry west wing + warm cedar cladding core.
  addBox(b, -20.8, -11.4, YP, YP + 4.95, -11.8, -1.4, '#9e9587', 0, { bottom: false });
  addBox(b, -11.4, 10.2, YP, YP + 5.65, -12.0, -1.6, '#b08355', 0, { bottom: false });
  for (const lx of [-19.0, -15.6, -12.8, 6.8, 9.2]) {
    addPillar(b, lx - 0.14, lx + 0.14, YP + 0.3, YP + 5.05, -1.55, -1.20, '#855832', 0);
  }

  // Wide floor-to-ceiling panoramic dining hall glass wall overlooking the reflection pond.
  b.pushQuad(0, [-10.8, YP + 0.08, -1.52], [5.4, YP + 0.08, -1.52], [5.4, YP + 5.45, -1.52], [-10.8, YP + 5.45, -1.52], '#334a54');
  b.pushQuad(BUCKET.GLOW, [-10.3, YP + 0.32, -1.46], [4.9, YP + 0.32, -1.46], [4.9, YP + 5.15, -1.46], [-10.3, YP + 5.15, -1.46], '#fde5a6');
  for (const mx of [-6.8, -2.8, 1.2]) {
    addPillar(b, mx - 0.09, mx + 0.09, YP + 0.08, YP + 5.45, -1.56, -1.32, '#5c3c24', 0);
  }
  addBox(b, -10.8, 5.4, YP + 2.75, YP + 2.98, -1.58, -1.28, '#6a462a', 0, { bottom: false });
  b.pushQuad(BUCKET.GLOW, [8.6, YP + 2.6, -12.06], [-10.2, YP + 2.6, -12.06], [-10.2, YP + 4.7, -12.06], [8.6, YP + 4.7, -12.06], '#f5da94');

  // Contemporary split-pitched timber-and-zinc eco roof rising cleanly to maxY = 11.0 m!
  const rRearY = 7.75, rPeakY = 11.00, rMidBackY = 9.05, rFrontEaveY = 6.95;
  const rThick = 0.38;
  b.pushQuad(0, [-22.2, rPeakY, -4.8], [11.4, rPeakY, -4.8], [11.4, rRearY, -13.2], [-22.2, rRearY, -13.2], '#4b555c');
  b.pushQuad(0, [11.4, rPeakY - rThick, -4.8], [-22.2, rPeakY - rThick, -4.8], [-22.2, rRearY - rThick, -13.2], [11.4, rRearY - rThick, -13.2], '#a87849');
  b.pushQuad(0, [-22.2, rPeakY - rThick, -4.8], [11.4, rPeakY - rThick, -4.8], [11.4, rPeakY, -4.8], [-22.2, rPeakY, -4.8], '#3b4349');
  b.pushQuad(BUCKET.GLOW, [-20.4, rMidBackY - 0.1, -4.95], [9.8, rMidBackY - 0.1, -4.95], [9.8, rPeakY - rThick - 0.05, -4.95], [-20.4, rPeakY - rThick - 0.05, -4.95], '#ffebb6');
  b.pushQuad(0, [-22.2, rFrontEaveY, 2.6], [11.4, rFrontEaveY, 2.6], [11.4, rMidBackY, -5.2], [-22.2, rMidBackY, -5.2], '#566168');
  b.pushQuad(0, [11.4, rFrontEaveY - rThick, 2.6], [-22.2, rFrontEaveY - rThick, 2.6], [-22.2, rMidBackY - rThick, -5.2], [11.4, rMidBackY - rThick, -5.2], '#b38252');
  b.pushQuad(0, [-22.2, rFrontEaveY - rThick, 2.6], [11.4, rFrontEaveY - rThick, 2.6], [11.4, rFrontEaveY, 2.6], [-22.2, rFrontEaveY, 2.6], '#40484f');
  b.pushTri(0, [-20.8, rRearY - 0.2, -11.8], [-20.8, rMidBackY - 0.2, -4.8], [-20.8, rPeakY - 0.2, -4.8], '#8d603a');
  b.pushTri(0, [10.2, rMidBackY - 0.2, -4.8], [10.2, rRearY - 0.2, -11.8], [10.2, rPeakY - 0.2, -4.8], '#8d603a');

  // Timber veranda glulam columns + warm under-eave lighting strip + west eco-cafe kiosk.
  for (const cx of [-20.4, -12.6, -5.2, 2.4, 9.8]) {
    addTriStrut(b, [cx, YP, 1.0], [cx, rFrontEaveY - rThick + 0.15, 1.9], 0.18, '#6e492b', 0);
  }
  b.pushQuad(BUCKET.GLOW, [-18.0, rFrontEaveY - rThick - 0.04, 1.5], [8.5, rFrontEaveY - rThick - 0.04, 1.5], [8.5, rFrontEaveY - rThick - 0.04, 0.9], [-18.0, rFrontEaveY - rThick - 0.04, 0.9], '#fce4a6');
  addSnackBooth(b, { x0: -19.6, x1: -14.8, z0: -1.4, z1: 0.45, y0: YP, awningHex: '#4f6d42' });

  // 3) Cantilevered Timber Scenic Viewing Terrace (x = 11.4..24.2, z = -10.8..5.6, elevated y = Y0 + 1.15).
  const YT = Y0 + 1.15; // 2.65 m
  addBox(b, 11.4, 18.8, Y0, YT - 0.24, -10.2, 4.6, '#878177', 0, { bottom: false });
  addBox(b, 11.4, 24.2, YT - 0.24, YT, -10.8, 5.6, '#a57242', 0, { bottom: true });
  for (const sz of [-8.4, -2.4, 3.8]) {
    addTriStrut(b, [18.6, Y0 + 0.15, sz], [23.6, YT - 0.24, sz], 0.16, '#434a52', 0);
  }
  addFrontStairs(b, {
    x0: 12.6, x1: 16.6, zTop: 5.6, zBot: 7.4, yBot: Y0, yTop: YT,
    steps: 3, stepHex: '#b38252', riserHex: '#825a36', cheekHex: '#765132',
  });
  // Perimeter safety railings + warm low deck accent glow.
  const rH = YT + 1.05;
  addBox(b, 23.95, 24.15, rH - 0.10, rH, -10.75, 5.55, '#593d26', 0, { bottom: false });
  addBox(b, 11.4, 24.15, rH - 0.10, rH, -10.75, -10.55, '#593d26', 0, { bottom: false });
  addBox(b, 16.6, 24.15, rH - 0.10, rH, 5.35, 5.55, '#593d26', 0, { bottom: false });
  for (const pz of [-10.65, -5.2, 0.2, 5.45]) {
    addPillar(b, 23.96, 24.12, YT, rH, pz - 0.07, pz + 0.07, '#43484f', 0);
  }
  for (const px of [15.4, 19.8]) {
    addPillar(b, px - 0.07, px + 0.07, YT, rH, -10.72, -10.58, '#43484f', 0);
  }
  b.pushQuad(BUCKET.GLOW, [24.22, YT - 0.20, -10.4], [24.22, YT - 0.20, 5.2], [24.22, YT - 0.04, 5.2], [24.22, YT - 0.04, -10.4], '#fae2a0');
  // Scenic viewing bench + panoramic photo frame portal on deck.
  addLeanBench(b, { x: 19.6, z: -2.4, y: YT, ry: -Math.PI * 0.5, length: 2.6, style: 'timber' });
  addPillar(b, 22.8, 23.1, YT, YT + 2.8, -4.4, -4.1, '#7c5330', 0);
  addPillar(b, 22.8, 23.1, YT, YT + 2.8, -1.2, -0.9, '#7c5330', 0);
  addBox(b, 22.75, 23.15, YT + 2.65, YT + 2.95, -4.5, -0.8, '#8f6138', 0, { bottom: false });

  // 4) Garden Reflection Pond & Arched Wooden Footbridge (rendered in BUCKET.MATTE -> strictly 2 draw calls!).
  addBox(b, -17.6, 8.8, Y0, Y0 + 0.28, 3.0, 9.8, '#9d978c', 0, { bottom: false });
  b.pushQuad(0, [-17.1, Y0 + 0.30, 9.3], [8.3, Y0 + 0.30, 9.3], [8.3, Y0 + 0.30, 3.5], [-17.1, Y0 + 0.30, 3.5], '#234a54');
  addBlob(b, { x: -15.4, y: Y0 + 0.52, z: 3.4, rx: 1.1, ry: 0.65, rz: 0.9, shadeHex: '#63605a', midHex: '#848078', sunHex: '#a39e95', jit: 0.18, sub: 0, seed: 521 });
  addBlob(b, { x: 6.8, y: Y0 + 0.48, z: 9.4, rx: 1.0, ry: 0.60, rz: 0.85, shadeHex: '#63605a', midHex: '#848078', sunHex: '#a39e95', jit: 0.18, sub: 0, seed: 522 });

  // Arched wooden footbridge spanning the reflection pond (x = -5.2..-2.2, z = 2.6..10.2).
  const brSegs = 3;
  const bz0 = 2.6, bz1 = 10.2;
  const bridgeY = z => {
    const u = ((z - bz0) / (bz1 - bz0)) * 2 - 1;
    return Y0 + 0.34 + 0.72 * (1 - u * u);
  };
  for (let i = 0; i < brSegs; i++) {
    const za = bz0 + (i / brSegs) * (bz1 - bz0);
    const zb = bz0 + ((i + 1) / brSegs) * (bz1 - bz0);
    const ya = bridgeY(za), yb = bridgeY(zb);
    b.pushQuad(0, [-5.1, yb, zb], [-2.3, yb, zb], [-2.3, ya, za], [-5.1, ya, za], '#a87544');
    b.pushQuad(0, [-5.1, yb - 0.18, zb], [-5.1, ya - 0.18, za], [-5.1, ya, za], [-5.1, yb, zb], '#6f4a2c');
    b.pushQuad(0, [-2.3, ya - 0.18, za], [-2.3, yb - 0.18, zb], [-2.3, yb, zb], [-2.3, ya, za], '#6f4a2c');
    addTriStrut(b, [-5.0, ya + 0.88, za], [-5.0, yb + 0.88, zb], 0.05, '#7a5230', 0);
    addTriStrut(b, [-2.4, ya + 0.88, za], [-2.4, yb + 0.88, zb], 0.05, '#7a5230', 0);
    addTriStrut(b, [-5.0, ya, za], [-5.0, ya + 0.88, za], 0.045, '#5e3d22', 0);
    addTriStrut(b, [-2.4, ya, za], [-2.4, ya + 0.88, za], 0.045, '#5e3d22', 0);
  }

  // 5) Shaded Rest Pavilion (x = 15.4..21.0, z = 7.8..12.6) with warm hanging glow lantern.
  const px0 = 15.4, px1 = 21.0, pz0 = 7.8, pz1 = 12.6;
  const pcx = (px0 + px1) * 0.5, pcz = (pz0 + pz1) * 0.5;
  addBox(b, px0, px1, Y0, Y0 + 0.36, pz0, pz1, '#a9a296', 0, { bottom: false });
  for (const cx of [px0 + 0.45, px1 - 0.45]) {
    for (const cz of [pz0 + 0.45, pz1 - 0.45]) {
      addTriStrut(b, [cx, Y0 + 0.36, cz], [cx, Y0 + 3.15, cz], 0.13, '#6e492b', 0);
    }
  }
  addTaperedBox(b, px0 - 0.55, px1 + 0.55, pz0 - 0.55, pz1 + 0.55, pcx - 1.0, pcx + 1.0, pcz - 0.25, pcz + 0.25, Y0 + 3.12, Y0 + 4.45, '#4b555c', true, 0);
  addBox(b, px0 - 0.55, px1 + 0.55, Y0 + 2.98, Y0 + 3.14, pz0 - 0.55, pz1 + 0.55, '#9d6e40', 0, { top: false, bottom: false });
  addBox(b, pcx - 0.26, pcx + 0.26, Y0 + 2.45, Y0 + 2.95, pcz - 0.26, pcz + 0.26, '#fce3a0', BUCKET.GLOW, { bottom: false });
  addLeanBench(b, { x: pcx, z: pcz + 1.3, y: Y0 + 0.36, ry: Math.PI, length: 2.2, style: 'timber' });

  // Garden benches + warm walkway bollards.
  addLeanBench(b, { x: -11.6, z: 11.6, y: Y0, ry: 0, length: 2.0, style: 'timber' });
  addLeanBench(b, { x: 4.2, z: 11.6, y: Y0, ry: 0, length: 2.0, style: 'timber' });
  for (const [bx, bz] of [[-7.0, 11.4], [-0.4, 11.4], [10.8, 11.4]]) {
    addPlazaBollard(b, { x: bx, z: bz, y: Y0, h: 1.0, postHex: '#4b3b2e', glowHex: '#fce29c' });
  }

  // 6) Lush Pine & Maple Park Grove framing the pond and eco hillside.
  addLeanPine(b, { x: -21.2, z: 10.6, y: Y0, scale: 1.08, leanX: 0.45, leanZ: -0.22, seed: 501 });
  addLeanMaple(b, { x: -20.6, z: 4.8, y: Y0, scale: 0.96, seed: 502 });
  addLeanMaple(b, { x: 10.6, z: 7.4, y: Y0, scale: 0.94, seed: 503 });
  addLeanPine(b, { x: -22.0, z: -9.8, y: Y0, scale: 1.02, leanX: -0.35, leanZ: 0.25, seed: 504 });
  addLeanZelkova(b, { x: -13.6, z: 12.2, y: Y0, scale: 0.88, seed: 505 });

  const outRel = 'models/heroes/shared-kr-rest-scenic.glb';
  const stats = await exportHeritageGlb(b, {
    prefix: 'shared_kr_rest_scenic',
    outPath: path.join(REPO_ROOT, 'public', outRel),
  });

  return {
    variant: 'scenic',
    id: 'shared-kr-rest-scenic',
    glb: outRel,
    nameKo: '한국 자연전망형 고속도로 휴게소',
    nameEn: 'Korean Scenic Eco-Park Expressway Rest Area Archetype',
    repOrigin: [127.3897, 37.2439],
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB archetype of a scenic Korean eco-park expressway rest area, generated by scripts/gen-reusable-kr-rest-areas.mjs. Features a deep hillside stone embankment skirt down to -5.0 m, warm timber-and-stone eco rest hall with split-pitched contemporary roof and glowing clerestory monitor peaking at 11.0 m (~50 x 30 m footprint), wide glass panoramic dining hall with warm interior glow, cantilevered timber scenic viewing terrace with steel struts, safety railings, and photo portal frame, garden reflection pond with arched wooden footbridge and stone boulders, shaded rest pavilion with warm hanging lantern, outdoor benches, bollards, and a lush pine, maple, and zelkova park grove. Shared across scenic nationwide expressway rest area placements in scripts/regional-landmarks/reusable/rest-areas.json (est, approxFacade, approxDims).',
    baseColl: [
      [-21.8, 11.2, -13.0, 1.2, 11.0],
      [11.4, 24.2, -10.8, 5.6, 5.6],
      [15.2, 21.2, 7.4, 13.0, 6.0],
    ],
    stats,
  };
}

// ============================================================================
// Archetype 3: Korean Neo-Hanok Giwa Expressway Rest Area
// (shared-kr-rest-hanok.glb, height ~12.0 m, ~48 x 28 m, ~55-85 KB, 2 draw calls)
// ============================================================================
async function buildHanokRestArea() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.05 },
    emissive: [0.88, 0.70, 0.36],
    seed: 6303,
  });

  // Courtyard stone deck at Y0 = 1.5 m; deep granite podium skirt down to minY = -5.0 m.
  // x0 = -23.55, x1 = 23.55, z0 = -13.55, z1 = 13.55, batter = 0.45 => exact 48.0 x 28.0 m footprint.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -23.55, x1: 23.55, z0: -13.55, z1: 13.55,
    topY: Y0, skirtDepth: 6.5,
    topHex: '#cbc4b6', sideHex: '#7d776e', copingHex: '#b3aba0',
    batter: 0.45, courses: 1,
  });

  // 1) Courtyard Ceremonial Flagstone Runner & Traditional Garden Lawns.
  b.pushQuad(0, [-4.8, Y0 + 0.03, 13.0], [4.8, Y0 + 0.03, 13.0], [4.8, Y0 + 0.03, 1.5], [-4.8, Y0 + 0.03, 1.5], '#ddd6c9');
  b.pushQuad(0, [-22.4, Y0 + 0.03, 11.4], [-11.5, Y0 + 0.03, 11.4], [-11.5, Y0 + 0.03, 6.6], [-22.4, Y0 + 0.03, 6.6], '#526b39');
  b.pushQuad(0, [9.5, Y0 + 0.03, 11.4], [22.4, Y0 + 0.03, 11.4], [22.4, Y0 + 0.03, 2.0], [9.5, Y0 + 0.03, 2.0], '#526b39');

  // 2) Raised Dressed Granite Main Hall Podium (Y0..YP = 2.5 m) + Wide Stone Stairs.
  const YP = Y0 + 1.0; // 2.5 m
  addBox(b, -20.6, 20.6, Y0, YP, -12.2, 0.8, '#b9b2a5', 0, { bottom: false });
  addFrontStairs(b, {
    x0: -4.8, x1: 4.8, zTop: 0.8, zBot: 3.0, yBot: Y0, yTop: YP,
    steps: 3, stepHex: '#d5cec2', riserHex: '#aba498', cheekHex: '#c1bab0',
  });

  // 3) Neo-Hanok Rest Area Main Hall (Central 5-bay Hall + Symmetrical Flanking Wings).
  addBox(b, -10.8, 10.8, YP, 7.65, -10.6, -1.8, '#e2dacb', 0, { bottom: false });
  addBox(b, -11.0, 11.0, 7.15, 7.68, -10.8, -1.55, '#66432a', 0, { top: false, bottom: false });
  b.pushQuad(BUCKET.GLOW, [-9.2, YP + 0.85, -1.74], [9.2, YP + 0.85, -1.74], [9.2, 6.75, -1.74], [-9.2, 6.75, -1.74], '#fbe29e');
  b.pushQuad(BUCKET.GLOW, [9.2, YP + 1.4, -10.66], [-9.2, YP + 1.4, -10.66], [-9.2, 6.4, -10.66], [9.2, 6.4, -10.66], '#f3d388');
  for (const mx of [-9.4, -3.1, 3.1, 9.4]) {
    addPillar(b, mx - 0.14, mx + 0.14, YP, 7.20, -1.88, -1.56, '#5c3b24', 0);
  }
  addBox(b, -9.4, 9.4, YP + 2.75, YP + 2.98, -1.84, -1.60, '#5c3b24', 0, { bottom: false });

  // Flanking hanok side wings with lean hipped dark-giwa roofs (eave 6.05 m -> ridge 8.70 m).
  for (const sx of [-1, 1]) {
    const wx0 = sx > 0 ? 10.8 : -19.6;
    const wx1 = sx > 0 ? 19.6 : -10.8;
    const wCx = (wx0 + wx1) * 0.5;
    addBox(b, wx0, wx1, YP, 6.15, -10.2, -2.0, '#ddd5c6', 0, { bottom: false });
    addBox(b, wx0 - 0.12, wx1 + 0.12, 5.78, 6.20, -10.32, -1.88, '#66432a', 0, { top: false, bottom: false });
    b.pushQuad(BUCKET.GLOW, [wx0 + 0.9, YP + 1.15, -1.94], [wx1 - 0.9, YP + 1.15, -1.94], [wx1 - 0.9, 5.25, -1.94], [wx0 + 0.9, 5.25, -1.94], '#f8dc94');
    // Lean traditional hipped giwa wing roof + ridge beam + eave fascia + under-eave warm glow.
    addTaperedBox(b, wx0 - 1.1, wx1 + 1.1, -11.3, -0.9, wCx - 3.3, wCx + 3.3, -6.35, -5.85, 6.05, 8.55, '#303640', false, 0);
    addBox(b, wCx - 3.45, wCx + 3.45, 8.50, 8.80, -6.40, -5.80, '#232830', 0, { bottom: false });
    addBox(b, wx0 - 1.1, wx1 + 1.1, 5.84, 6.06, -11.3, -0.9, '#dad4c8', 0, { top: false, bottom: false });
    b.pushQuad(BUCKET.GLOW, [wx0 - 0.5, 5.66, -1.25], [wx1 + 0.5, 5.66, -1.25], [wx1 + 0.5, 5.86, -1.25], [wx0 - 0.5, 5.86, -1.25], '#f6d486');
  }

  // Sweeping Central Neo-Hanok Dark Giwa Paljak Roof crowning the main hall (maxY = 12.0 m!).
  addPaljakRoof(b, {
    cx: 0, cz: -6.2,
    eaveX: 13.4, eaveZ: 6.4, ridgeX: 8.6,
    eaveH: 7.65, ridgeH: 11.20, topH: 12.00,
    eaveLift: 0.48, ridgeLift: 0.24, xSegs: 2, zSegs: 2,
    gableSplit: 0.42, glowHex: '#f6d486', addGlow: true,
    gableHex: '#e4ddd0', tileHexA: '#2b313a', tileHexB: '#363d47',
  });

  // 4) Continuous Timber Colonnade Walkway (toenmaru veranda along front podium).
  for (const cx of [-18.6, -13.4, -7.2, 7.2, 13.4, 18.6]) {
    addPillar(b, cx - 0.22, cx + 0.22, YP, YP + 0.24, 0.08, 0.52, '#ada79b', 0);
    addTriStrut(b, [cx, YP + 0.24, 0.30], [cx, 5.95, 0.30], 0.16, '#7a3428', 0);
  }
  addBox(b, -19.0, 19.0, 5.82, 6.12, 0.10, 0.50, '#5f3d26', 0, { bottom: false });

  // 5) Neo-Hanok Outdoor Snack-Bar Canopy Booths on West Forecourt (x = -20.2..-10.0, z = 2.0..4.3).
  addSnackBooth(b, { x0: -20.2, x1: -15.4, z0: 2.0, z1: 4.3, y0: Y0, awningHex: '#333a44' });
  addSnackBooth(b, { x0: -14.8, x1: -10.0, z0: 2.0, z1: 4.3, y0: Y0, awningHex: '#333a44' });
  addTaperedBox(b, -20.8, -9.4, 1.5, 5.2, -19.6, -10.6, 3.1, 3.6, Y0 + 2.80, Y0 + 3.85, '#313740', true, 0);
  b.pushQuad(BUCKET.GLOW, [-20.0, Y0 + 2.66, 4.95], [-10.2, Y0 + 2.66, 4.95], [-10.2, Y0 + 2.82, 4.95], [-20.0, Y0 + 2.82, 4.95], '#f6d68a');

  // 6) Courtyard Hexagonal Hanok Rest Pavilion (정자, x = 15.6, z = 7.4).
  const pCx = 15.6, pCz = 7.4, pR = 2.85;
  addSmoothLathe(b, {
    cx: pCx, cz: pCz, sides: 6, capTop: true,
    rings: [
      { y: Y0, r: pR * 1.05, hex: '#9e978c' },
      { y: Y0 + 0.52, r: pR * 1.00, hex: '#b6afa3' },
      { y: Y0 + 0.54, r: pR * 0.90, hex: PALETTE.pineMaru },
      { y: Y0 + 0.62, r: pR * 0.90, hex: PALETTE.pineMaru },
    ],
  });
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i / 6) * Math.PI * 2;
    const cx = pCx + Math.cos(a) * (pR * 0.80);
    const cz = pCz + Math.sin(a) * (pR * 0.80);
    addTriStrut(b, [cx, Y0 + 0.62, cz], [cx, Y0 + 3.25, cz], 0.12, PALETTE.crimson, 0);
  }
  addBox(b, pCx - 0.24, pCx + 0.24, Y0 + 2.45, Y0 + 2.95, pCz - 0.24, pCz + 0.24, '#fce29c', BUCKET.GLOW, { bottom: false });
  addOctagonalRoof(b, {
    cx: pCx, cz: pCz,
    eaveR: pR * 1.32, eaveY: Y0 + 3.22, apexY: Y0 + 5.05,
    sides: 6, rings: 1, eaveLift: 0.22, angleOff: Math.PI / 6,
    addGlow: true, glowHex: '#f6d68a',
  });

  // 7) Low Traditional Stone Garden Wall (damjang) with Giwa Coping along South Perimeter.
  for (const [wx0, wx1] of [[-22.4, -6.2], [6.2, 22.4]]) {
    addBox(b, wx0, wx1, Y0, Y0 + 1.25, 11.75, 12.25, '#c5beb0', 0, { top: false, bottom: false });
    addBox(b, wx0 - 0.12, wx1 + 0.12, Y0 + 1.25, Y0 + 1.52, 11.60, 12.40, '#313740', 0, { bottom: false });
  }
  for (const gx of [-6.0, 6.0]) {
    addPillar(b, gx - 0.48, gx + 0.48, Y0, Y0 + 2.15, 11.55, 12.45, '#aba497', 0);
    addBox(b, gx - 0.56, gx + 0.56, Y0 + 2.15, Y0 + 2.42, 11.45, 12.55, '#313740', 0, { bottom: false });
  }

  // 8) Stone Lanterns, Courtyard Benches, & Korean Red Pines.
  addLeanStoneLantern(b, { x: -5.4, z: 8.6, y: Y0, scale: 0.90 });
  addLeanStoneLantern(b, { x: 5.4, z: 8.6, y: Y0, scale: 0.90 });
  addLeanBench(b, { x: -8.6, z: 9.6, y: Y0, ry: 0, length: 2.0, style: 'granite' });
  addLeanBench(b, { x: 8.6, z: 9.6, y: Y0, ry: 0, length: 2.0, style: 'granite' });

  addLeanPine(b, { x: -19.2, z: 9.0, y: Y0, scale: 1.05, leanX: 0.45, leanZ: -0.20, seed: 601 });
  addLeanPine(b, { x: -13.6, z: 9.2, y: Y0, scale: 0.92, leanX: -0.35, leanZ: -0.15, seed: 602 });
  addLeanPine(b, { x: 20.6, z: 4.0, y: Y0, scale: 1.02, leanX: -0.40, leanZ: 0.22, seed: 603 });
  addLeanZelkova(b, { x: -21.2, z: -4.2, y: Y0, scale: 0.92, seed: 604 });

  const outRel = 'models/heroes/shared-kr-rest-hanok.glb';
  const stats = await exportHeritageGlb(b, {
    prefix: 'shared_kr_rest_hanok',
    outPath: path.join(REPO_ROOT, 'public', outRel),
  });

  return {
    variant: 'hanok',
    id: 'shared-kr-rest-hanok',
    glb: outRel,
    nameKo: '한국 한옥 기와형 고속도로 휴게소',
    nameEn: 'Korean Neo-Hanok Giwa Expressway Rest Area Archetype',
    repOrigin: [129.1844, 35.7582],
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB archetype of a Korean neo-hanok giwa expressway rest area, generated by scripts/gen-reusable-kr-rest-areas.mjs. Features a deep granite podium skirt down to -5.0 m, raised granite main hall podium with wide ceremonial entrance stairs, five-bay central neo-hanok hall with sweeping dark giwa paljak roof peaking at 12.0 m (~48 x 28 m footprint) and symmetrical flanking hipped giwa wings, continuous timber colonnade walkway, tiled outdoor snack-bar canopy booths, low traditional stone garden wall with giwa coping and stone gate piers, hexagonal courtyard rest pavilion with warm hanging lantern, hexagonal stone lanterns, granite benches, warm eave and changhoji evening illumination, and Korean red pine and zelkova trees. Shared across heritage-region expressway rest area placements in scripts/regional-landmarks/reusable/rest-areas.json (est, approxFacade, approxDims).',
    baseColl: [
      [-20.6, 20.6, -12.2, 0.8, 12.0],
      [-20.8, -9.4, 1.5, 5.2, 5.4],
      [12.2, 19.0, 4.0, 10.8, 6.6],
    ],
    stats,
  };
}

// ============================================================================
// 24 Iconic Korean Expressway Rest Areas Nationwide (Outside Seoul 25-gu)
// ============================================================================
const REST_AREA_SITES = [
  // Gyeongbu Expressway (경부고속도로)
  {
    id: 'rest-giheung',
    name: '기흥휴게소',
    enName: 'Giheung Service Area',
    gu: '경기 용인시',
    enGu: 'Yongin, Gyeonggi',
    lat: 37.2323,
    lon: 127.1046,
    variant: 'modern',
    ry: 0.14,
    scale: 1.04,
  },
  {
    id: 'rest-anseong',
    name: '안성휴게소',
    enName: 'Anseong Service Area',
    gu: '경기 안성시',
    enGu: 'Anseong, Gyeonggi',
    lat: 37.0758,
    lon: 127.1319,
    variant: 'modern',
    ry: 0.10,
    scale: 1.05,
  },
  {
    id: 'rest-manghyang',
    name: '망향휴게소',
    enName: 'Manghyang Service Area',
    gu: '충남 천안시',
    enGu: 'Cheonan, Chungnam',
    lat: 36.8548,
    lon: 127.1818,
    variant: 'modern',
    ry: -0.18,
    scale: 1.02,
  },
  {
    id: 'rest-cheonan-samgeori',
    name: '천안삼거리휴게소',
    enName: 'Cheonan Samgeori Service Area',
    gu: '충남 천안시',
    enGu: 'Cheonan, Chungnam',
    lat: 36.7876,
    lon: 127.1731,
    variant: 'hanok',
    ry: 0.28,
    scale: 1.02,
  },
  {
    id: 'rest-jukam',
    name: '죽암휴게소',
    enName: 'Jukam Service Area',
    gu: '대전 대덕구',
    enGu: 'Daedeok-gu, Daejeon',
    lat: 36.4472,
    lon: 127.4342,
    variant: 'modern',
    ry: -0.35,
    scale: 1.00,
  },
  {
    id: 'rest-geumgang',
    name: '금강휴게소',
    enName: 'Geumgang Service Area',
    gu: '충북 옥천군',
    enGu: 'Okcheon, Chungbuk',
    lat: 36.2789,
    lon: 127.6746,
    variant: 'scenic',
    ry: -0.68,
    scale: 1.06,
  },
  {
    id: 'rest-chupungnyeong',
    name: '추풍령휴게소',
    enName: 'Chupungnyeong Service Area',
    gu: '경북 김천시',
    enGu: 'Gimcheon, Gyeongbuk',
    lat: 36.2121,
    lon: 127.9970,
    variant: 'scenic',
    ry: -0.45,
    scale: 1.00,
  },
  {
    id: 'rest-chilgok',
    name: '칠곡휴게소',
    enName: 'Chilgok Service Area',
    gu: '경북 칠곡군',
    enGu: 'Chilgok, Gyeongbuk',
    lat: 36.0266,
    lon: 128.4310,
    variant: 'modern',
    ry: -0.52,
    scale: 1.04,
  },
  {
    id: 'rest-gyeongju',
    name: '경주휴게소',
    enName: 'Gyeongju Service Area',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.7582,
    lon: 129.1844,
    variant: 'hanok',
    ry: 0.22,
    scale: 1.06,
  },
  {
    id: 'rest-eonyang',
    name: '언양휴게소',
    enName: 'Eonyang Service Area',
    gu: '울산 울주군',
    enGu: 'Ulju, Ulsan',
    lat: 35.5955,
    lon: 129.1249,
    variant: 'modern',
    ry: 0.18,
    scale: 0.98,
  },
  // Yeongdong Expressway (영동고속도로)
  {
    id: 'rest-deokpyeong',
    name: '덕평자연휴게소',
    enName: 'Deokpyeong Eco-Service Area',
    gu: '경기 이천시',
    enGu: 'Icheon, Gyeonggi',
    lat: 37.2439,
    lon: 127.3897,
    variant: 'scenic',
    ry: 1.52,
    scale: 1.08,
  },
  {
    id: 'rest-yeoju',
    name: '여주휴게소',
    enName: 'Yeoju Service Area',
    gu: '경기 여주시',
    enGu: 'Yeoju, Gyeonggi',
    lat: 37.2432,
    lon: 127.5653,
    variant: 'modern',
    ry: 1.48,
    scale: 1.02,
  },
  {
    id: 'rest-hoengseong',
    name: '횡성휴게소',
    enName: 'Hoengseong Service Area',
    gu: '강원 횡성군',
    enGu: 'Hoengseong, Gangwon',
    lat: 37.4565,
    lon: 128.1112,
    variant: 'hanok',
    ry: 1.24,
    scale: 1.00,
  },
  {
    id: 'rest-pyeongchang',
    name: '평창휴게소',
    enName: 'Pyeongchang Service Area',
    gu: '강원 평창군',
    enGu: 'Pyeongchang, Gangwon',
    lat: 37.5892,
    lon: 128.4239,
    variant: 'scenic',
    ry: 1.32,
    scale: 1.02,
  },
  {
    id: 'rest-daegwallyeong',
    name: '강릉대관령휴게소',
    enName: 'Gangneung Daegwallyeong Service Area',
    gu: '강원 강릉시',
    enGu: 'Gangneung, Gangwon',
    lat: 37.7351,
    lon: 128.8172,
    variant: 'scenic',
    ry: 1.68,
    scale: 1.04,
  },
  // Seohaean Expressway (서해안고속도로)
  {
    id: 'rest-haengdamdo',
    name: '행담도휴게소',
    enName: 'Haengdamdo Service Area',
    gu: '충남 당진시',
    enGu: 'Dangjin, Chungnam',
    lat: 36.9447,
    lon: 126.8072,
    variant: 'scenic',
    ry: -0.26,
    scale: 1.08,
  },
  {
    id: 'rest-seosan',
    name: '서산휴게소',
    enName: 'Seosan Service Area',
    gu: '충남 서산시',
    enGu: 'Seosan, Chungnam',
    lat: 36.7376,
    lon: 126.5880,
    variant: 'modern',
    ry: 0.42,
    scale: 0.98,
  },
  {
    id: 'rest-daecheon',
    name: '대천휴게소',
    enName: 'Daecheon Service Area',
    gu: '충남 보령시',
    enGu: 'Boryeong, Chungnam',
    lat: 36.4050,
    lon: 126.5559,
    variant: 'modern',
    ry: 0.08,
    scale: 1.00,
  },
  // Honam Expressway (호남고속도로)
  // Namhae Expressway (남해고속도로)
  {
    id: 'rest-jinyoung',
    name: '진영휴게소',
    enName: 'Jinyoung Service Area',
    gu: '경남 김해시',
    enGu: 'Gimhae, Gyeongnam',
    lat: 35.2916,
    lon: 128.7495,
    variant: 'modern',
    ry: 1.44,
    scale: 1.02,
  },
  // Jungang Expressway (중앙고속도로)
  {
    id: 'rest-andong',
    name: '안동휴게소',
    enName: 'Andong Service Area',
    gu: '경북 안동시',
    enGu: 'Andong, Gyeongbuk',
    lat: 36.5078,
    lon: 128.6061,
    variant: 'hanok',
    ry: -0.14,
    scale: 1.02,
  },
  // Seoul-Yangyang Expressway (서울양양고속도로)
  {
    id: 'rest-gapyeong',
    name: '가평휴게소',
    enName: 'Gapyeong Service Area',
    gu: '경기 가평군',
    enGu: 'Gapyeong, Gyeonggi',
    lat: 37.7099,
    lon: 127.4981,
    variant: 'scenic',
    ry: 1.38,
    scale: 1.06,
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

function sampleDemBatched(pointsXZ, cacheDir) {
  const out = [];
  for (let i = 0; i < pointsXZ.length; i += DEM_BATCH_SIZE) {
    out.push(...sampleDemPoints(pointsXZ.slice(i, i + DEM_BATCH_SIZE), cacheDir));
  }
  return out;
}

async function main() {
  // Step 1: Build all 3 reusable expressway rest area GLB archetypes.
  const built = [
    await buildModernRestArea(),
    await buildScenicRestArea(),
    await buildHanokRestArea(),
  ];
  const byVariant = Object.fromEntries(built.map(a => [a.variant, a]));

  // Step 2: Write all 3 CC-BY-SA-4.0 asset manifests in contributions/assets/.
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
      `[REST-GLB] ${a.id}: tris=${a.stats.triangles}, bytes=${a.stats.bytes} (${(a.stats.bytes / 1024).toFixed(1)} KB), `
      + `draws=${a.stats.drawCalls}, minY=${round2(a.stats.minY)}, maxY=${round2(a.stats.maxY)}, `
      + `span=${round2(a.stats.spanX)}x${round2(a.stats.spanZ)}m`
    );
  }

  // Step 3: Validate uniqueness, outside Seoul 25-gu, and >= 250 m clearance against existing heroLandmarks
  // (excluding own IDs so the generator remains strictly idempotent after integration).
  const ownIds = new Set(REST_AREA_SITES.map(s => s.id));
  const ws = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/world-static.json'), 'utf8'));
  const otherExisting = ws.heroLandmarks.filter(h => !ownIds.has(h.id));
  const otherNames = new Set(otherExisting.map(h => h.name));
  const otherXZ = otherExisting.map(h => ({ id: h.id, name: h.name, xz: latLonToXZ(h.lat, h.lon, REPO_ROOT) }));

  const seenIds = new Set();
  const seenNames = new Set();
  const seenEnNames = new Set();
  const siteXZ = REST_AREA_SITES.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));

  for (let i = 0; i < REST_AREA_SITES.length; i++) {
    const s = REST_AREA_SITES[i];
    if (isInsideSeoul25Gu(s.lat, s.lon)) {
      throw new Error(`${s.id} (${s.lat}, ${s.lon}) lies inside Seoul 25-gu bounding box`);
    }
    if (seenIds.has(s.id)) {
      throw new Error(`Duplicate rest area id: ${s.id}`);
    }
    if (seenNames.has(s.name) || otherNames.has(s.name)) {
      throw new Error(`Duplicate rest area Korean name: ${s.name}`);
    }
    if (seenEnNames.has(s.enName)) {
      throw new Error(`Duplicate rest area English name: ${s.enName}`);
    }
    seenIds.add(s.id);
    seenNames.add(s.name);
    seenEnNames.add(s.enName);

    const [x, z] = siteXZ[i];
    for (const ex of otherXZ) {
      const d = Math.hypot(x - ex.xz[0], z - ex.xz[1]);
      if (d < MIN_CLEARANCE_M) {
        throw new Error(`${s.id} is only ${d.toFixed(1)} m from existing landmark ${ex.id} (< ${MIN_CLEARANCE_M} m)`);
      }
    }
    for (let j = i + 1; j < REST_AREA_SITES.length; j++) {
      const d = Math.hypot(x - siteXZ[j][0], z - siteXZ[j][1]);
      if (d < MIN_CLEARANCE_M) {
        throw new Error(`${s.id} is only ${d.toFixed(1)} m from ${REST_AREA_SITES[j].id} (< ${MIN_CLEARANCE_M} m)`);
      }
    }
  }

  // Step 4: Sample real Terrarium DEM elevation for all 24 rest area sites.
  const demVals = sampleDemBatched(siteXZ, DEM_CACHE_DIR);
  const combinedI18n = {};
  const landmarks = [];

  for (let i = 0; i < REST_AREA_SITES.length; i++) {
    const s = REST_AREA_SITES[i];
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
      variant: s.variant,
      hero: {
        id: s.id,
        name: s.name,
        gu: s.gu,
        lat: s.lat,
        lon: s.lon,
        h: scaledH,
        exclusionRadius: 24,
        kr: 1,
        est: 1,
      },
      demY: round2(demY),
      meta: {
        id: s.id,
        r: metaR,
        far: false,
        near: 1800,
        pre: 350,
        ev: 700,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.4,
        glb: arch.glb,
        ry: round3(s.ry),
        scale: round2(s.scale),
        coll,
        yOff: -1.5,
      },
      treeClear: [s.lat, s.lon, 26, `고속도로 휴게소 ${s.name}`],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/rest-areas.json');
  const catalogDoc = {
    batch: 'reusable-kr-rest-areas',
    reusable: true,
    testFile: 'tests/reusable-kr-rest-areas.mjs',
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
  console.log(`[REST-CAT] Wrote ${landmarks.length} expressway rest area placements -> ${path.relative(REPO_ROOT, catalogPath)}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
