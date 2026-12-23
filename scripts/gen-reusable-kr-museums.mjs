// Procedural generator for 3 reusable Korean regional museum, science center, and art gallery
// archetype GLBs and a declarative placement catalog across 14 major regional Korean sites.
//
// Builds:
//   1. public/models/heroes/shared-kr-museum-national.glb  (height ~14.5 m, ~46 x 32 m, ~55-85 KB, 2 draw calls)
//   2. public/models/heroes/shared-kr-museum-science.glb   (height ~18.5 m, ~44 x 34 m, ~55-85 KB, 2 draw calls)
//   3. public/models/heroes/shared-kr-museum-art.glb       (height ~13.0 m, ~40 x 30 m, ~50-80 KB, 2 draw calls)
//   4. contributions/assets/shared-kr-museum-{national,science,art}.json (CC-BY-SA-4.0)
//   5. scripts/regional-landmarks/reusable/museums.json    (14 real regional museum sites)
//
// Run: TERRARIUM_CACHE=/tmp/terrarium_museums node scripts/gen-reusable-kr-museums.mjs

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
  normalizeVec3,
  addBox,
  addPillar,
  addTaperedBox,
  addPolyFrustum,
  addBlob,
  addPaljakRoof,
  addTerrainPlinthSkirt,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE_DIR = process.env.TERRARIUM_CACHE || '/tmp/terrarium_museums';
const MIN_CLEARANCE_M = 250;

const round2 = v => Math.round(v * 100) / 100;
const round3 = v => Math.round(v * 1000) / 1000;

// Shared-vertex smooth multi-ring revolution lathe (compact bytes + clean shading).
function addSmoothLathe(b, { cx = 0, cz = 0, rings, sides = 12, angleOff = 0, bucket = 0, capTop = false } = {}) {
  const n = Math.max(5, Math.round(sides));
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

// Compact 3-sided tilted tube loop (orbital ring / planetary ring) with shared vertices.
function addTiltedRing(b, {
  cx = 0, cy = 0, cz = 0, rx = 2.4, rz = 2.4, tubeR = 0.08,
  tiltX = 0, tiltZ = 0, segs = 18, hex = '#c8d2dc', bucket = 0,
} = {}) {
  const cosX = Math.cos(tiltX), sinX = Math.sin(tiltX);
  const cosZ = Math.cos(tiltZ), sinZ = Math.sin(tiltZ);
  const rot = (x, y, z) => {
    const y1 = y * cosX - z * sinX;
    const z1 = y * sinX + z * cosX;
    const x2 = x * cosZ - y1 * sinZ;
    const y2 = x * sinZ + y1 * cosZ;
    return [cx + x2, cy + y2, cz + z1];
  };
  const rotDir = (x, y, z) => {
    const y1 = y * cosX - z * sinX;
    const z1 = y * sinX + z * cosX;
    const x2 = x * cosZ - y1 * sinZ;
    const y2 = x * sinZ + y1 * cosZ;
    return normalizeVec3([x2, y2, z1]);
  };

  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  const col = hexToLinear(hex);
  const sides = 3;

  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const px = ca * rx, pz = sa * rz;
    for (let k = 0; k < sides; k++) {
      const phi = (k / sides) * Math.PI * 2;
      const cp = Math.cos(phi), sp = Math.sin(phi);
      const p = rot(px + ca * cp * tubeR, sp * tubeR, pz + sa * cp * tubeR);
      const n = rotDir(ca * cp, sp, sa * cp);
      positions.push(p[0], p[1], p[2]);
      normals.push(n[0], n[1], n[2]);
      colors.push(col[0], col[1], col[2]);
    }
  }
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    const b0 = i * sides;
    const b1 = j * sides;
    for (let k = 0; k < sides; k++) {
      const kn = (k + 1) % sides;
      indices.push(b0 + k, b1 + k, b1 + kn);
      indices.push(b0 + k, b1 + kn, b0 + kn);
    }
  }
  b.pushIndexedMesh(bucket, positions, normals, colors, indices);
}

// Lean square Korean stone pagoda tier (oksin body + stepped corbel + pitched okgaeseok roof).
function addLeanPagodaTier(b, {
  cx = 0, cz = 0, y0 = 0,
  bodyW = 1.2, bodyH = 0.85, corbelH = 0.20, eaveW = 2.1, roofH = 0.34, topW = 0.9,
  stoneHex = '#b2aca0', corbelHex = '#9c968b', roofHex = '#c4beb2',
} = {}) {
  const bw = bodyW * 0.5, ew = eaveW * 0.5, tw = topW * 0.5;
  const y1 = y0 + bodyH;
  const y2 = y1 + corbelH;
  const y3 = y2 + roofH;
  addPillar(b, cx - bw, cx + bw, y0, y1, cz - bw, cz + bw, stoneHex, 0);
  addTaperedBox(b, cx - bw, cx + bw, cz - bw, cz + bw, cx - ew, cx + ew, cz - ew, cz + ew, y1, y2, corbelHex, false, 0);
  addTaperedBox(b, cx - ew, cx + ew, cz - ew, cz + ew, cx - tw, cx + tw, cz - tw, cz + tw, y2, y3, roofHex, true, 0);
  return y3;
}

// Lean Korean hipped dark-giwa roof for small bell pavilion (compact crisp silhouette + warm glow strip).
function addLeanBellRoof(b, { cx = 0, cz = 0, yEave = 4.7, yRidge = 6.2, halfW = 2.4, ridgeHalf = 0.75, glowHex = '#f6d486' } = {}) {
  addTaperedBox(b, cx - halfW, cx + halfW, cz - halfW, cz + halfW, cx - ridgeHalf, cx + ridgeHalf, cz - 0.14, cz + 0.14, yEave, yRidge, '#313740', true, 0);
  addBox(b, cx - ridgeHalf - 0.12, cx + ridgeHalf + 0.12, yRidge - 0.04, yRidge + 0.18, cz - 0.16, cz + 0.16, '#232830', 0, { bottom: false });
  // Eave fascia trim + warm under-eave glow band.
  addBox(b, cx - halfW, cx + halfW, yEave - 0.18, yEave + 0.02, cz - halfW, cz + halfW, '#d8d2c6', 0, { top: false, bottom: false });
  const gw = halfW - 0.35;
  b.pushQuad(BUCKET.GLOW, [cx - gw, yEave - 0.36, cz + gw], [cx + gw, yEave - 0.36, cz + gw], [cx + gw, yEave - 0.16, cz + gw], [cx - gw, yEave - 0.16, cz + gw], glowHex);
  b.pushQuad(BUCKET.GLOW, [cx + gw, yEave - 0.36, cz - gw], [cx - gw, yEave - 0.36, cz - gw], [cx - gw, yEave - 0.16, cz - gw], [cx + gw, yEave - 0.16, cz - gw], glowHex);
}

// Compact shared-vertex geodesic planetarium sphere/dome (sub = 2, ~120 verts, ~5.5 KB).
function addGeodesicDome(b, {
  cx = 0, cy = 8.0, cz = 0, radius = 8.5, sub = 2,
  minLocalY = -5.4, hexLight = '#f1f5f8', hexMid = '#dce3eb', hexShade = '#c9d3df',
  bucket = 0,
} = {}) {
  const t = (1 + Math.sqrt(5)) / 2;
  const rawVerts = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ].map(normalizeVec3);
  let faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  const verts = rawVerts.slice();
  for (let s = 0; s < sub; s++) {
    const cache = new Map();
    const mid = (i0, i1) => {
      const key = i0 < i1 ? `${i0}_${i1}` : `${i1}_${i0}`;
      let idx = cache.get(key);
      if (idx == null) {
        const a = verts[i0], c = verts[i1];
        idx = verts.length;
        verts.push(normalizeVec3([(a[0] + c[0]) * 0.5, (a[1] + c[1]) * 0.5, (a[2] + c[2]) * 0.5]));
        cache.set(key, idx);
      }
      return idx;
    };
    const next = [];
    for (const [i0, i1, i2] of faces) {
      const a = mid(i0, i1), c = mid(i1, i2), d = mid(i2, i0);
      next.push([i0, a, d], [i1, c, a], [i2, d, c], [a, c, d]);
    }
    faces = next;
  }

  const cLight = hexToLinear(hexLight);
  const cMid = hexToLinear(hexMid);
  const cShade = hexToLinear(hexShade);

  const vMap = new Map();
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const getVert = vi => {
    let out = vMap.get(vi);
    if (out != null) return out;
    const v = verts[vi];
    const ly = Math.max(minLocalY, v[1] * radius);
    out = positions.length / 3;
    positions.push(cx + v[0] * radius, cy + ly, cz + v[2] * radius);
    normals.push(v[0], v[1], v[2]);
    const col = v[1] > 0.52 ? cLight : (v[1] < -0.10 ? cShade : (vi % 2 === 0 ? cLight : cMid));
    colors.push(col[0], col[1], col[2]);
    vMap.set(vi, out);
    return out;
  };

  for (const [i0, i1, i2] of faces) {
    const y0 = verts[i0][1] * radius;
    const y1 = verts[i1][1] * radius;
    const y2 = verts[i2][1] * radius;
    if (y0 < minLocalY && y1 < minLocalY && y2 < minLocalY) continue;
    indices.push(getVert(i0), getVert(i1), getVert(i2));
  }
  b.pushIndexedMesh(bucket, positions, normals, colors, indices);
}

// Lean Korean Red Pine (sculpted leaning reddish trunk + 3 tiered needle pads).
function addLeanPine(b, { x = 0, z = 0, y = 0, scale = 1.0, leanX = 0.45, leanZ = -0.2, seed = 1 } = {}) {
  const s = scale;
  addTriStrut(b, [x, y - 0.08 * s, z], [x + leanX * 0.65 * s, y + 2.4 * s, z + leanZ * 0.65 * s], 0.21 * s, PALETTE.pineBarkBase, 0);
  addTriStrut(b, [x + leanX * 0.65 * s, y + 2.4 * s, z + leanZ * 0.65 * s], [x + leanX * s, y + 4.4 * s, z + leanZ * s], 0.13 * s, PALETTE.pineBarkTop, 0);
  const pads = [
    { dx: leanX * 0.9 - 0.8, dy: 3.1, dz: leanZ * 0.9 + 0.5, rx: 1.65, ry: 0.55, rz: 1.45 },
    { dx: leanX * 1.1 + 0.9, dy: 3.7, dz: leanZ * 1.1 - 0.4, rx: 1.55, ry: 0.52, rz: 1.40 },
    { dx: leanX * 1.0, dy: 4.5, dz: leanZ * 1.0, rx: 1.45, ry: 0.54, rz: 1.35 },
  ];
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    addBlob(b, {
      x: x + p.dx * s, y: y + p.dy * s, z: z + p.dz * s,
      rx: p.rx * s, ry: p.ry * s, rz: p.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.18, sub: 0, flattenBottom: 0.60, seed: seed + i * 29,
    });
  }
}

// Lean Korean Zelkova Park Tree (flared trunk + broad multi-lobe umbrella crown).
function addLeanZelkova(b, { x = 0, z = 0, y = 0, scale = 1.0, seed = 1 } = {}) {
  const s = scale;
  addSmoothLathe(b, {
    cx: x, cz: z, sides: 5, capTop: false,
    rings: [
      { y: y - 0.08 * s, r: 0.36 * s, hex: '#494037' },
      { y: y + 1.4 * s, r: 0.24 * s, hex: '#5e5347' },
      { y: y + 3.0 * s, r: 0.19 * s, hex: '#685c4f' },
    ],
  });
  const lobes = [
    { dx: 0, dy: 4.9, dz: 0, rx: 2.35, ry: 1.45, rz: 2.25 },
    { dx: -1.3, dy: 4.0, dz: 0.7, rx: 1.65, ry: 1.05, rz: 1.55 },
    { dx: 1.3, dy: 4.1, dz: -0.6, rx: 1.65, ry: 1.05, rz: 1.55 },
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

// Lean Korean octagonal stone lantern (seokdeung) using shared-vertex lathe.
function addLeanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.92 } = {}) {
  const s = scale;
  addBox(b, x - 0.44 * s, x + 0.44 * s, y, y + 0.24 * s, z - 0.44 * s, z + 0.44 * s, '#9c968b', 0, { bottom: false });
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

// Lean rotated park bench ('timber' or 'granite') with crisp silhouette and low byte cost.
function addLeanBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.0, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const c = Math.cos(ry), s = Math.sin(ry);
  const xf = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  const boxL = (lx0, lx1, ly0, ly1, lz0, lz1, hex) => {
    const p00 = xf(lx0, ly0, lz1), p10 = xf(lx1, ly0, lz1), p11 = xf(lx1, ly1, lz1), p01 = xf(lx0, ly1, lz1);
    const q00 = xf(lx1, ly0, lz0), q10 = xf(lx0, ly0, lz0), q11 = xf(lx0, ly1, lz0), q01 = xf(lx1, ly1, lz0);
    b.pushQuad(0, p00, p10, p11, p01, hex);
    b.pushQuad(0, q00, q10, q11, q01, hex);
    b.pushQuad(0, p10, q00, q01, p11, hex);
    b.pushQuad(0, q10, p00, p01, q11, hex);
    b.pushQuad(0, p01, p11, q01, q11, hex);
  };
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * (hl * 0.66);
      boxL(lx - 0.14, lx + 0.14, y, y + 0.38, -0.22, 0.22, '#948e84');
    }
    boxL(-hl, hl, y + 0.38, y + 0.48, -0.28, 0.28, '#bcb6aa');
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * (hl * 0.72);
    boxL(lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, '#33312e');
  }
  boxL(-hl, hl, y + 0.44, y + 0.50, -0.22, 0.22, PALETTE.cedarLight);
  boxL(-hl, hl, y + 0.62, y + 0.82, -0.31, -0.23, PALETTE.cedarDark);
}

// Clean architectural granite/concrete stepped stairs along +Z.
function addFrontStairs(b, { x0, x1, zTop, zBot, yBot, yTop, steps = 4, stepHex = '#ccc6ba', riserHex = '#a8a296', cheekHex = '#b8b2a6' } = {}) {
  const n = Math.max(2, steps);
  const dy = (yTop - yBot) / n;
  const dz = (zBot - zTop) / n;
  for (let i = 0; i < n; i++) {
    const sy1 = yTop - i * dy;
    const sz0 = zTop + i * dz;
    const sz1 = zTop + (i + 1) * dz;
    addBox(b, x0, x1, yBot, sy1, sz0, sz1, i % 2 === 0 ? stepHex : riserHex, 0, { bottom: false, back: false });
  }
  const cw = 0.52;
  addBox(b, x0 - cw, x0, yBot, yTop + 0.32, zTop, zBot + 0.22, cheekHex, 0, { bottom: false });
  addBox(b, x1, x1 + cw, yBot, yTop + 0.32, zTop, zBot + 0.22, cheekHex, 0, { bottom: false });
}

// Shallow reflection pool rendered in BUCKET.MATTE (keeps strictly 2 draw calls total!).
function addReflectionPool(b, { x0, x1, z0, z1, y = 0, rimW = 0.40, rimH = 0.25, rimHex = '#bcb6aa', waterHex = '#23424d' } = {}) {
  addBox(b, x0, x1, y, y + rimH, z0, z1, rimHex, 0, { bottom: false });
  const wy = y + rimH + 0.02;
  b.pushQuad(
    0,
    [x0 + rimW, wy, z1 - rimW],
    [x1 - rimW, wy, z1 - rimW],
    [x1 - rimW, wy, z0 + rimW],
    [x0 + rimW, wy, z0 + rimW],
    waterHex
  );
}

// Compact glowing architectural bollard lamp.
function addPlazaBollard(b, { x, z, y = 0, h = 1.1, postHex = '#383d44', glowHex = '#fae2a0' } = {}) {
  addPillar(b, x - 0.13, x + 0.13, y, y + h * 0.68, z - 0.13, z + 0.13, postHex, 0);
  addBox(b, x - 0.12, x + 0.12, y + h * 0.68, y + h * 0.96, z - 0.12, z + 0.12, glowHex, BUCKET.GLOW, { bottom: false });
}

// ============================================================================
// Archetype 1: Korean National Museum & Outdoor Stone Relic Garden
// (shared-kr-museum-national.glb, ~14.5 m tall, ~46 x 32 m, ~55-85 KB)
// ============================================================================
async function buildNationalMuseum() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.06 },
    emissive: [0.86, 0.68, 0.36],
    seed: 1101,
  });

  // Terrace surface at Y0 = 1.5 m (matches yOff: -1.5 so plaza sits flush with DEM ground);
  // deep granite embankment skirt extends 6.5 m down to minY = -5.0 m.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -22.5, x1: 22.5, z0: -15.5, z1: 15.5,
    topY: Y0, skirtDepth: 6.5,
    topHex: '#c9c2b5', sideHex: '#827c72', copingHex: '#b3aba0',
    batter: 0.45, courses: 2,
  });

  // Forecourt ceremonial flagstone runner & garden lawns (flush quads).
  b.pushQuad(0, [-6.0, Y0 + 0.03, 15.0], [6.0, Y0 + 0.03, 15.0], [6.0, Y0 + 0.03, 4.8], [-6.0, Y0 + 0.03, 4.8], '#d7d0c4');
  b.pushQuad(0, [-21.2, Y0 + 0.03, 14.8], [-16.0, Y0 + 0.03, 14.8], [-16.0, Y0 + 0.03, 5.2], [-21.2, Y0 + 0.03, 5.2], '#536e3b');
  b.pushQuad(0, [16.0, Y0 + 0.03, 14.8], [21.2, Y0 + 0.03, 14.8], [21.2, Y0 + 0.03, 5.2], [16.0, Y0 + 0.03, 5.2], '#536e3b');

  // 2) Raised granite podium (Y0..Y0+1.5) + wide ceremonial entrance stairs.
  const YP = Y0 + 1.5; // 3.0 m
  addBox(b, -19.2, 19.2, Y0, YP, -12.8, 1.9, '#bdb6aa', 0, { bottom: false });
  addFrontStairs(b, {
    x0: -6.2, x1: 6.2, zTop: 1.9, zBot: 5.0, yBot: Y0, yTop: YP,
    steps: 4, stepHex: '#d5cec2', riserHex: '#b0a99d', cheekHex: '#c2bbb0',
  });

  // 3) Dignified contemporary Korean National Museum main hall (YP=3.0..10.6 m).
  addBox(b, -17.4, 17.4, YP, YP + 6.9, -11.4, -0.8, '#d9d2c4', 0, { bottom: false });
  addBox(b, -17.65, 17.65, YP, YP + 0.95, -11.65, -0.55, '#8c867c', 0, { top: false, bottom: false });
  addBox(b, -18.5, 18.5, YP + 6.7, YP + 7.65, -12.0, 1.1, '#cbc3b4', 0);

  // Front grand colonnade: 6 grand dressed limestone piers spanning front portico.
  for (const cx of [-16.2, -11.4, -6.6, 6.6, 11.4, 16.2]) {
    addPillar(b, cx - 0.48, cx + 0.48, YP, YP + 6.75, -0.05, 0.85, '#ddd6c9', 0);
  }

  // Glazed central lobby atrium with warm museum night illumination + slim bronze mullions.
  b.pushQuad(0, [-6.2, YP + 0.05, -0.74], [6.2, YP + 0.05, -0.74], [6.2, YP + 6.3, -0.74], [-6.2, YP + 6.3, -0.74], '#354856');
  b.pushQuad(BUCKET.GLOW, [-5.8, YP + 0.3, -0.68], [5.8, YP + 0.3, -0.68], [5.8, YP + 5.95, -0.68], [-5.8, YP + 5.95, -0.68], '#fae0a0');
  for (const mx of [-3.2, 0.0, 3.2]) {
    addPillar(b, mx - 0.09, mx + 0.09, YP + 0.05, YP + 6.3, -0.76, -0.58, '#46413b', 0);
  }
  addBox(b, -4.5, 4.5, YP + 2.75, YP + 3.12, -0.6, 1.55, '#42474e', 0);

  // Flanking symmetrical gallery wings with vertical stone fins & clerestory glow ribbons.
  for (const sx of [-1, 1]) {
    const wx0 = sx > 0 ? 10.2 : -18.0;
    const wx1 = sx > 0 ? 18.0 : -10.2;
    addBox(b, wx0, wx1, YP, YP + 6.75, -11.6, 0.2, '#cfc8ba', 0, { bottom: false });
    b.pushQuad(BUCKET.GLOW, [wx0 + 0.6, YP + 5.1, 0.26], [wx1 - 0.6, YP + 5.1, 0.26], [wx1 - 0.6, YP + 5.95, 0.26], [wx0 + 0.6, YP + 5.95, 0.26], '#f6d892');
    for (let k = 0; k < 2; k++) {
      const fx = wx0 + 2.2 + k * 3.4;
      addPillar(b, fx - 0.16, fx + 0.16, YP + 1.0, YP + 6.65, 0.18, 0.46, '#ded7ca', 0);
    }
    addBox(b, wx0 - 0.15, wx1 + 0.15, YP + 6.75, YP + 7.75, -11.75, 0.35, '#b8b1a4', 0, { bottom: false });
  }

  // Rear facade clerestory glow band.
  b.pushQuad(BUCKET.GLOW, [11.5, YP + 4.4, -11.46], [-11.5, YP + 4.4, -11.46], [-11.5, YP + 5.7, -11.46], [11.5, YP + 5.7, -11.46], '#f2d38a');

  // 4) Sweeping neo-traditional dark-giwa hipped/paljak roof crowning the central hall (maxY = 14.5 m).
  addBox(b, -11.6, 11.6, YP + 7.5, YP + 8.15, -9.8, -1.6, '#d2cbbd', 0, { bottom: false });
  b.pushQuad(BUCKET.GLOW, [-11.2, YP + 7.62, -1.54], [11.2, YP + 7.62, -1.54], [11.2, YP + 8.02, -1.54], [-11.2, YP + 8.02, -1.54], '#f5d78c');
  addPaljakRoof(b, {
    cx: 0, cz: -5.7,
    eaveX: 14.4, eaveZ: 6.3, ridgeX: 9.5,
    eaveH: 10.9, ridgeH: 13.85, topH: 14.5,
    eaveLift: 0.45, ridgeLift: 0.22, xSegs: 3, zSegs: 2,
    gableSplit: 0.42, glowHex: '#f6d486', addGlow: true,
    gableHex: '#dfd8ca', tileHexA: '#2e343d', tileHexB: '#383f49',
  });

  // 5) Outdoor Stone Relic Garden (야외 석조유물 정원, z = 5.5..14.8, at Y0 = 1.5).
  addReflectionPool(b, { x0: -15.4, x1: -7.4, z0: 5.8, z1: 9.8, y: Y0, rimHex: '#beb7ab', waterHex: '#23424d' });
  addReflectionPool(b, { x0: 7.4, x1: 15.4, z0: 5.8, z1: 9.8, y: Y0, rimHex: '#beb7ab', waterHex: '#23424d' });

  // Left Relic Lawn: Miniature 3-story granite stone pagoda (삼층석탑, x = -13.0, z = 12.5).
  addBox(b, -15.0, -11.0, Y0, Y0 + 0.30, 10.5, 14.5, '#aba498', 0, { bottom: false });
  addBox(b, -14.1, -11.9, Y0 + 0.30, Y0 + 0.82, 11.4, 13.6, '#bcb5a8', 0, { bottom: false });
  let py = Y0 + 0.82;
  py = addLeanPagodaTier(b, { cx: -13.0, cz: 12.5, y0: py, bodyW: 1.22, bodyH: 0.85, corbelH: 0.18, eaveW: 2.10, roofH: 0.34, topW: 0.94 });
  py = addLeanPagodaTier(b, { cx: -13.0, cz: 12.5, y0: py, bodyW: 0.94, bodyH: 0.60, corbelH: 0.16, eaveW: 1.68, roofH: 0.28, topW: 0.72 });
  py = addLeanPagodaTier(b, { cx: -13.0, cz: 12.5, y0: py, bodyW: 0.70, bodyH: 0.44, corbelH: 0.14, eaveW: 1.28, roofH: 0.24, topW: 0.44 });
  addPolyFrustum(b, { cx: -13.0, cz: 12.5, y0: py, y1: py + 0.55, r0: 0.15, r1: 0.03, sides: 6, hex: '#c8c1b4', capTop: false });

  // Right Relic Lawn: Traditional Bell Pavilion silhouette (종각, x = 13.0, z = 12.5).
  addBox(b, 11.0, 15.0, Y0, Y0 + 0.60, 10.5, 14.5, '#b4ada0', 0, { bottom: false });
  for (const bx of [11.65, 14.35]) {
    for (const bz of [11.15, 13.85]) {
      addTriStrut(b, [bx, Y0 + 0.60, bz], [bx, Y0 + 3.25, bz], 0.15, '#7c3428', 0);
    }
  }
  addSmoothLathe(b, {
    cx: 13.0, cz: 12.5, sides: 10, bucket: 0, capTop: true,
    rings: [
      { y: Y0 + 1.15, r: 0.76, hex: '#495248' },
      { y: Y0 + 1.60, r: 0.68, hex: '#545e53' },
      { y: Y0 + 2.30, r: 0.60, hex: '#4e584d' },
      { y: Y0 + 2.75, r: 0.38, hex: '#444d44' },
      { y: Y0 + 2.95, r: 0.12, hex: '#3d453d' },
    ],
  });
  addLeanBellRoof(b, { cx: 13.0, cz: 12.5, yEave: Y0 + 3.20, yRidge: Y0 + 4.70, halfW: 2.45, ridgeHalf: 0.85, glowHex: '#f6d486' });

  // Pair of Korean octagonal stone lanterns (seokdeung) + granite benches.
  addLeanStoneLantern(b, { x: -5.4, z: 11.4, y: Y0, scale: 0.92 });
  addLeanStoneLantern(b, { x: 5.4, z: 11.4, y: Y0, scale: 0.92 });
  addLeanBench(b, { x: -8.6, z: 12.6, y: Y0, ry: 0, length: 2.0, style: 'granite' });
  addLeanBench(b, { x: 8.6, z: 12.6, y: Y0, ry: 0, length: 2.0, style: 'granite' });

  // 6) Pine & Zelkova trees framing the museum and outdoor stone relic garden (span ~46 x 32 m).
  addLeanPine(b, { x: -18.8, z: 12.0, y: Y0, scale: 1.12, leanX: 0.45, leanZ: -0.2, seed: 101 });
  addLeanPine(b, { x: 18.8, z: 12.0, y: Y0, scale: 1.10, leanX: -0.45, leanZ: -0.2, seed: 202 });
  addLeanZelkova(b, { x: -19.2, z: -4.0, y: Y0, scale: 1.02, seed: 303 });
  addLeanZelkova(b, { x: 19.2, z: -4.0, y: Y0, scale: 1.04, seed: 404 });

  const outRel = 'models/heroes/shared-kr-museum-national.glb';
  const stats = await exportHeritageGlb(b, {
    prefix: 'shared_kr_museum_national',
    outPath: path.join(REPO_ROOT, 'public', outRel),
  });

  return {
    variant: 'national',
    id: 'shared-kr-museum-national',
    glb: outRel,
    nameKo: '국립박물관 및 야외 석조유물 정원',
    nameEn: 'Korean National Museum and Outdoor Stone Relic Garden Archetype',
    repOrigin: [129.2279, 35.8294],
    notes: 'Original reusable procedural GLB archetype of a regional Korean national museum and outdoor stone relic garden, generated by scripts/gen-reusable-kr-museums.mjs. Features a deep granite terrace skirt down to -5.0 m, raised podium with wide ceremonial entrance stairs, dressed limestone colonnade facade with glazed warm-lit lobby atrium, sweeping neo-traditional dark-giwa paljak roof wing (14.5 m total height, ~46 x 32 m footprint), twin shallow reflection pools, miniature 3-story granite stone pagoda, bronze bell pavilion silhouette, pair of octagonal stone lanterns, granite benches, and Korean red pine and zelkova trees. Shared across regional national museum placements in scripts/regional-landmarks/reusable/museums.json (est, approxFacade, approxDims).',
    baseColl: [
      [-19.2, 19.2, -12.8, 2.0, 14.5],
      [-15.0, -11.0, 10.5, 14.5, 6.2],
      [11.0, 15.0, 10.5, 14.5, 6.4],
    ],
    stats,
  };
}

// ============================================================================
// Archetype 2: Regional National Science Center & Planetarium Dome Plaza
// (shared-kr-museum-science.glb, ~18.5 m tall, ~44 x 34 m, ~55-85 KB)
// ============================================================================
async function buildScienceMuseum() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.42, metal: 0.24 },
    emissive: [0.46, 0.80, 0.90],
    seed: 2202,
  });

  // Terrace surface at Y0 = 1.5 m; deep concrete embankment skirt down to minY = -5.0 m.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -21.5, x1: 21.5, z0: -16.5, z1: 16.5,
    topY: Y0, skirtDepth: 6.5,
    topHex: '#cdd1d6', sideHex: '#6e757e', copingHex: '#aeb5be',
    batter: 0.42, courses: 2,
  });

  // Plaza circular inlaid geometry around front orbital sculpture court.
  addSmoothLathe(b, {
    cx: -2.8, cz: 10.4, sides: 16, capTop: true,
    rings: [
      { y: Y0, r: 5.2, hex: '#b6bec8' },
      { y: Y0 + 0.08, r: 5.2, hex: '#b6bec8' },
      { y: Y0 + 0.09, r: 3.9, hex: '#d8dde3' },
      { y: Y0 + 0.14, r: 3.9, hex: '#d8dde3' },
    ],
  });

  // 2) Broad science center concrete podium (Y0..Y0+1.1) + wide approach steps.
  const YP = Y0 + 1.1; // 2.6 m
  addBox(b, -18.6, 18.6, Y0, YP, -13.6, 2.5, '#b8bfc8', 0, { bottom: false });
  addFrontStairs(b, {
    x0: -8.0, x1: 2.8, zTop: 2.5, zBot: 5.0, yBot: Y0, yTop: YP,
    steps: 4, stepHex: '#d5dae0', riserHex: '#9da5b0', cheekHex: '#aeb6c0',
  });

  // 3) Sleek futuristic cantilevered silver-glass exhibition hall (west/center, YP=2.6..15.1 m).
  addBox(b, -15.4, 6.0, YP, YP + 4.1, -11.4, 1.4, '#2d465a', 0, { bottom: false });
  b.pushQuad(BUCKET.GLOW, [-14.6, YP + 0.3, 1.46], [5.2, YP + 0.3, 1.46], [5.2, YP + 3.85, 1.46], [-14.6, YP + 3.85, 1.46], '#9ee6f2');
  b.pushQuad(BUCKET.GLOW, [5.2, YP + 0.3, -11.46], [-14.6, YP + 0.3, -11.46], [-14.6, YP + 3.85, -11.46], [5.2, YP + 3.85, -11.46], '#8bdcf0');
  for (const cx of [-14.8, -10.0, -5.2, -0.4, 4.8]) {
    addTriStrut(b, [cx, YP, 2.15], [cx, YP + 4.2, 2.15], 0.24, '#c8d0d9', 0);
  }
  for (const mx of [-11.4, -7.6, -3.8, 0.0, 3.4]) {
    addPillar(b, mx - 0.08, mx + 0.08, YP, YP + 4.1, 1.42, 1.60, '#5a6674', 0);
  }

  // Cantilevered upper silver-aluminum exhibition wing (prow reaching z = +4.4).
  addBox(b, -18.6, 6.8, YP + 4.1, YP + 10.6, -11.8, 3.6, '#c8d1da', 0);
  addTaperedBox(b, -18.0, 6.2, 1.4, 3.6, -19.0, 7.2, 1.4, 4.4, YP + 4.1, YP + 7.2, '#b7c1cc', false, 0);
  addTaperedBox(b, -19.0, 7.2, 1.4, 4.4, -18.2, 6.4, 1.4, 3.8, YP + 7.2, YP + 10.6, '#d5dde5', true, 0);
  // Blue-silver curtain-wall ribbon windows + glowing cyan-warm fascia strips (flush quads).
  b.pushQuad(0, [-18.4, YP + 6.1, 4.18], [6.6, YP + 6.1, 4.18], [6.6, YP + 8.5, 4.18], [-18.4, YP + 8.5, 4.18], '#3a5970');
  b.pushQuad(BUCKET.GLOW, [-18.0, YP + 8.75, 4.16], [6.2, YP + 8.75, 4.16], [6.2, YP + 9.35, 4.16], [-18.0, YP + 9.35, 4.16], '#b2f0fa');
  b.pushQuad(0, [-18.68, YP + 6.1, -10.6], [-18.68, YP + 6.1, 2.8], [-18.68, YP + 8.5, 2.8], [-18.68, YP + 8.5, -10.6], '#3a5970');
  b.pushQuad(BUCKET.GLOW, [-18.70, YP + 8.75, -10.2], [-18.70, YP + 8.75, 2.4], [-18.70, YP + 9.35, 2.4], [-18.70, YP + 9.35, -10.2], '#a2e8f6');
  b.pushQuad(0, [5.6, YP + 6.1, -11.86], [-17.4, YP + 6.1, -11.86], [-17.4, YP + 8.5, -11.86], [5.6, YP + 8.5, -11.86], '#3a5970');
  for (let fx = -16.0; fx <= 4.0; fx += 4.0) {
    addPillar(b, fx - 0.14, fx + 0.14, YP + 4.2, YP + 10.55, 3.92, 4.35, '#dfe5ec', 0);
  }
  // Sloped aerospace rooftop monitor canopy.
  addTaperedBox(b, -15.2, 3.2, -10.0, 0.8, -14.0, 2.0, -9.0, -0.5, YP + 10.6, YP + 12.5, '#adb7c2', true, 0);
  b.pushQuad(BUCKET.GLOW, [-13.6, YP + 11.1, 0.72], [1.8, YP + 11.1, 0.72], [1.8, YP + 11.8, 0.72], [-13.6, YP + 11.8, 0.72], '#d6f5fc');

  // Glazed skybridge connecting exhibition hall to planetarium dome.
  addBox(b, 5.2, 9.6, YP + 4.4, YP + 7.8, -5.2, -1.6, '#b4bec9', 0);
  b.pushQuad(BUCKET.GLOW, [5.6, YP + 5.1, -1.54], [9.2, YP + 5.1, -1.54], [9.2, YP + 7.2, -1.54], [5.6, YP + 7.2, -1.54], '#9ee6f2');
  b.pushQuad(BUCKET.GLOW, [9.2, YP + 5.1, -5.26], [5.6, YP + 5.1, -5.26], [5.6, YP + 7.2, -5.26], [9.2, YP + 7.2, -5.26], '#9ee6f2');

  // 4) Iconic White Faceted Geodesic Planetarium Dome (천체투영관 돔, top = 18.5 m!).
  const dCx = 11.2, dCz = -2.2;
  addSmoothLathe(b, {
    cx: dCx, cz: dCz, sides: 16, capTop: true,
    rings: [
      { y: YP, r: 8.2, hex: '#434d59' },
      { y: YP + 2.0, r: 8.0, hex: '#3b444f' },
    ],
  });
  addSmoothLathe(b, {
    cx: dCx, cz: dCz, sides: 16, bucket: BUCKET.GLOW, capTop: false,
    rings: [
      { y: YP + 2.0, r: 7.85, hex: '#aef0fa' },
      { y: YP + 2.95, r: 7.85, hex: '#aef0fa' },
    ],
  });
  addSmoothLathe(b, {
    cx: dCx, cz: dCz, sides: 16, capTop: true,
    rings: [
      { y: YP + 2.95, r: 8.15, hex: '#c8d1da' },
      { y: YP + 3.40, r: 7.95, hex: '#d4dce4' },
    ],
  });

  // White faceted geodesic sphere rising cleanly to maxY = 18.5 m (cy = 10.2, r = 8.3 => top = 18.5 m!).
  addGeodesicDome(b, {
    cx: dCx, cy: 10.2, cz: dCz, radius: 8.3, sub: 2,
    minLocalY: -4.4,
    hexLight: '#f1f5f8', hexMid: '#dde4ec', hexShade: '#cbd4df',
    bucket: 0,
  });

  // Dynamic tilted equatorial orbital ring circling the planetarium dome.
  addTiltedRing(b, {
    cx: dCx, cy: 10.4, cz: dCz, rx: 9.1, rz: 9.1, tubeR: 0.20,
    tiltX: 0.30, tiltZ: -0.22, segs: 22, hex: '#98a6b5', bucket: 0,
  });

  // 5) Outdoor Science Plaza: Abstract Orbital Sculpture, Benches, & Light Bollards.
  const sCx = -2.8, sCz = 10.4;
  addSmoothLathe(b, {
    cx: sCx, cz: sCz, sides: 10, capTop: true,
    rings: [
      { y: Y0 + 0.14, r: 2.05, hex: '#88919c' },
      { y: Y0 + 0.72, r: 1.72, hex: '#98a1ac' },
      { y: Y0 + 0.74, r: 0.34, hex: '#adb6c0' },
      { y: Y0 + 1.55, r: 0.22, hex: '#bac3cd' },
    ],
  });
  addGeodesicDome(b, {
    cx: sCx, cy: Y0 + 3.35, cz: sCz, radius: 0.62, sub: 1,
    minLocalY: -0.7, hexLight: '#f6e7a8', hexMid: '#b8f2fc', hexShade: '#9be8f7',
    bucket: BUCKET.GLOW,
  });
  addTiltedRing(b, { cx: sCx, cy: Y0 + 3.35, cz: sCz, rx: 2.30, rz: 1.62, tubeR: 0.08, tiltX: 0.95, tiltZ: 0.35, segs: 14, hex: '#d3dce5', bucket: 0 });
  addTiltedRing(b, { cx: sCx, cy: Y0 + 3.35, cz: sCz, rx: 2.30, rz: 1.62, tubeR: 0.08, tiltX: -0.90, tiltZ: 0.85, segs: 14, hex: '#bec9d4', bucket: 0 });
  addTiltedRing(b, { cx: sCx, cy: Y0 + 3.35, cz: sCz, rx: 2.15, rz: 2.15, tubeR: 0.075, tiltX: 0.38, tiltZ: -0.75, segs: 14, hex: '#dfe6ee', bucket: 0 });

  addLeanBench(b, { x: -10.5, z: 9.8, y: Y0, ry: Math.PI * 0.25, length: 2.1, style: 'timber' });
  addLeanBench(b, { x: 4.9, z: 9.8, y: Y0, ry: -Math.PI * 0.25, length: 2.1, style: 'timber' });
  addLeanBench(b, { x: -10.5, z: 13.4, y: Y0, ry: 0, length: 2.1, style: 'granite' });
  addLeanBench(b, { x: 4.9, z: 13.4, y: Y0, ry: 0, length: 2.1, style: 'granite' });

  for (const [bx, bz] of [[-9.0, 6.2], [3.8, 6.2], [-8.6, 14.5], [3.0, 14.5]]) {
    addPlazaBollard(b, { x: bx, z: bz, y: Y0, h: 1.15, postHex: '#434b54', glowHex: '#b4f0fa' });
  }

  // 6) Surrounding manicured science park trees (span ~44 x 34 m).
  addLeanZelkova(b, { x: -17.6, z: 12.2, y: Y0, scale: 1.02, seed: 501 });
  addLeanZelkova(b, { x: 17.6, z: 12.0, y: Y0, scale: 1.00, seed: 502 });
  addLeanPine(b, { x: -18.2, z: -13.0, y: Y0, scale: 1.05, leanX: 0.35, leanZ: 0.2, seed: 503 });
  addLeanPine(b, { x: 18.2, z: -12.8, y: Y0, scale: 1.02, leanX: -0.35, leanZ: 0.2, seed: 504 });

  const outRel = 'models/heroes/shared-kr-museum-science.glb';
  const stats = await exportHeritageGlb(b, {
    prefix: 'shared_kr_museum_science',
    outPath: path.join(REPO_ROOT, 'public', outRel),
  });

  return {
    variant: 'science',
    id: 'shared-kr-museum-science',
    glb: outRel,
    nameKo: '국립과학관 및 천체투영관 광장',
    nameEn: 'Korean Regional Science Center and Planetarium Dome Plaza Archetype',
    repOrigin: [127.3765, 36.3755],
    notes: 'Original reusable procedural GLB archetype of a regional Korean national science center and planetarium dome plaza, generated by scripts/gen-reusable-kr-museums.mjs. Features a deep architectural concrete terrace skirt down to -5.0 m, cantilevered silver-aluminum and glass exhibition hall with glowing cyan-warm entrance atrium and rooftop solar-wing monitor, iconic white faceted geodesic planetarium dome with equatorial orbital ring (18.5 m total height, ~44 x 34 m footprint), glazed connecting skybridge, outdoor science plaza with intersecting orbital sculpture, modern benches, illuminated bollards, and surrounding trees. Shared across regional science center placements in scripts/regional-landmarks/reusable/museums.json (est, approxFacade, approxDims).',
    baseColl: [
      [-19.0, 7.2, -12.0, 4.4, 15.1],
      [3.0, 19.5, -10.5, 6.2, 18.5],
      [-5.2, -0.4, 8.0, 12.8, 7.2],
    ],
    stats,
  };
}

// ============================================================================
// Archetype 3: Contemporary Municipal/Provincial Art Gallery & Outdoor Sculpture Park
// (shared-kr-museum-art.glb, ~13.0 m tall, ~40 x 30 m, ~50-80 KB)
// ============================================================================
async function buildArtMuseum() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.08 },
    emissive: [0.88, 0.72, 0.42],
    seed: 3303,
  });

  // Terrace surface at Y0 = 1.5 m; deep stone podium skirt down to minY = -5.0 m.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -19.5, x1: 19.5, z0: -14.5, z1: 14.5,
    topY: Y0, skirtDepth: 6.5,
    topHex: '#d4cfc5', sideHex: '#76736d', copingHex: '#bab4a9',
    batter: 0.40, courses: 2,
  });

  // Minimalist plaza paving + reflective terrace pool on front-left.
  addBox(b, -5.6, 5.6, Y0, Y0 + 0.06, 4.2, 13.8, '#ded9cf', 0);
  addReflectionPool(b, { x0: -16.4, x1: -6.4, z0: 2.2, z1: 8.6, y: Y0, rimW: 0.36, rimH: 0.24, rimHex: '#cbc5ba', waterHex: '#253d47' });
  for (const sz of [3.8, 5.4, 7.0]) {
    addBox(b, -8.3, -7.2, Y0, Y0 + 0.28, sz - 0.44, sz + 0.44, '#dad5cb', 0);
  }

  // 2) Wide low architectural stone gallery podium (Y0..Y0+0.9) + approach steps.
  const YP = Y0 + 0.9; // 2.4 m
  addBox(b, -17.2, 17.2, Y0, YP, -11.8, 2.0, '#c0bab0', 0);
  addFrontStairs(b, {
    x0: -5.6, x1: 5.6, zTop: 2.0, zBot: 4.1, yBot: Y0, yTop: YP,
    steps: 4, stepHex: '#dad5cb', riserHex: '#aba59b', cheekHex: '#c6c0b5',
  });

  // 3) Sculptural contemporary Korean art gallery: stacked travertine & exposed-concrete boxes (maxY = 13.0 m).
  addBox(b, -15.6, 15.4, YP, YP + 4.4, -11.0, 1.1, '#a9a49c', 0);
  addBox(b, -8.2, 8.2, YP + 0.05, YP + 4.05, 0.55, 0.85, '#34414b', 0);
  addBox(b, -7.8, 7.8, YP + 0.25, YP + 3.85, 0.72, 0.96, '#fbe4a8', BUCKET.GLOW);
  for (const mx of [-5.4, -1.8, 1.8, 5.4]) {
    addBox(b, mx - 0.08, mx + 0.08, YP + 0.05, YP + 4.05, 0.82, 1.05, '#3a3835', 0);
  }
  // Wide cantilevered entrance canopy with knife-edge bronze fascia & warm linear soffit glow.
  addBox(b, -10.2, 10.2, YP + 3.85, YP + 4.42, 0.8, 5.3, '#43413e', 0);
  addBox(b, -8.0, 8.0, YP + 3.74, YP + 3.86, 2.5, 3.0, '#fbe3a4', BUCKET.GLOW);
  addPillar(b, -9.0, -8.58, YP, YP + 3.85, 4.0, 4.42, '#4c4946', 0);
  addPillar(b, 8.58, 9.0, YP, YP + 3.85, 4.0, 4.42, '#4c4946', 0);

  // Stacked Upper Box A (West Floating Travertine Box cantilevering over reflective pool, YP+4.4..YP+9.0).
  addBox(b, -17.2, 1.5, YP + 4.4, YP + 9.0, -9.6, 3.1, '#dfd7c8', 0);
  addBox(b, -17.0, 1.3, YP + 4.20, YP + 4.42, -9.4, 2.9, '#5a5650', 0);
  addBox(b, -16.6, 0.9, YP + 7.5, YP + 8.32, 2.96, 3.20, '#fae2a2', BUCKET.GLOW);
  addBox(b, -17.32, -17.12, YP + 7.5, YP + 8.32, -9.0, 2.5, '#fae2a2', BUCKET.GLOW);
  for (const fx of [-13.5, -8.5, -3.5]) {
    addBox(b, fx - 0.12, fx + 0.12, YP + 7.42, YP + 8.40, 3.06, 3.28, '#46433f', 0);
  }
  addBox(b, -17.35, 1.65, YP + 8.88, YP + 9.10, -9.75, 3.25, '#ece5d8', 0);

  // Stacked Upper Box B (East Offset Gallery Monitor Tower, top = 13.0 m!).
  addBox(b, 0.6, 16.2, YP + 4.4, 11.8, -11.2, -0.8, '#c8c2b7', 0);
  addBox(b, 2.2, 6.2, YP + 5.0, 11.2, -0.95, -0.68, '#fae0a0', BUCKET.GLOW);
  for (const vx of [3.5, 4.9]) {
    addBox(b, vx - 0.08, vx + 0.08, YP + 5.0, 11.2, -0.82, -0.58, '#4a4743', 0);
  }
  // Vertical bronze sun-louver screen along the east wall.
  for (let lz = -10.0; lz <= -2.0; lz += 2.0) {
    addBox(b, 16.12, 16.46, YP + 4.6, 11.6, lz - 0.12, lz + 0.12, '#695645', 0);
  }
  // North-light clerestory skylight monitor crowning East Box (top = 13.0 m).
  addBox(b, 1.8, 15.0, 11.8, 13.0, -10.2, -2.2, '#d8d2c6', 0);
  addBox(b, 2.2, 14.6, 12.02, 12.78, -2.35, -2.08, '#fbe4a8', BUCKET.GLOW);
  addBox(b, 2.2, 14.6, 12.02, 12.78, -10.32, -10.05, '#f6db96', BUCKET.GLOW);

  // Rear gallery window ribbon.
  addBox(b, -13.0, 13.0, YP + 5.3, YP + 6.7, -11.35, -11.02, '#f5d994', BUCKET.GLOW);

  // 4) Outdoor Sculpture Park (야외 조각공원, z = 5.5..13.5, at Y0 = 1.5).
  // Sculpture 1: Poolside dark-bronze stacked monolith rising from reflective water.
  addBox(b, -13.0, -11.2, Y0, Y0 + 0.55, 4.6, 6.4, '#8d8880', 0);
  addTaperedBox(b, -12.55, -11.65, 5.05, 5.95, -12.38, -11.82, 5.22, 5.78, Y0 + 0.55, Y0 + 2.15, '#443d37', true, 0);
  addTaperedBox(b, -12.48, -11.72, 5.12, 5.88, -12.22, -11.98, 5.38, 5.62, Y0 + 2.15, Y0 + 4.05, '#594e44', true, 0);

  // Sculpture 2: Minimalist white travertine arch-and-sphere frame on concrete pedestal.
  addBox(b, 4.8, 7.6, Y0, Y0 + 0.65, 8.8, 11.6, '#9c978f', 0);
  addBox(b, 5.15, 5.65, Y0 + 0.65, Y0 + 3.25, 9.95, 10.45, '#e8e2d6', 0);
  addBox(b, 6.75, 7.25, Y0 + 0.65, Y0 + 3.25, 9.95, 10.45, '#e8e2d6', 0);
  addBox(b, 5.15, 7.25, Y0 + 3.25, Y0 + 3.72, 9.95, 10.45, '#f0ebe0', 0);
  addGeodesicDome(b, {
    cx: 6.2, cy: Y0 + 1.95, cz: 10.2, radius: 0.66, sub: 1,
    minLocalY: -0.7, hexLight: '#dfd9cd', hexMid: '#cfc8ba', hexShade: '#b8b1a4', bucket: 0,
  });

  // Sculpture 3: Corten-steel red geometric folded ribbon sculpture on basalt plinth.
  addBox(b, 12.2, 15.0, Y0, Y0 + 0.52, 7.2, 9.6, '#484a4d', 0);
  addTaperedBox(b, 12.6, 13.8, 7.8, 8.8, 13.2, 14.5, 7.9, 8.9, Y0 + 0.52, Y0 + 2.15, '#9d4a2e', true, 0);
  addTaperedBox(b, 13.2, 14.5, 7.9, 8.9, 12.7, 13.7, 8.0, 8.8, Y0 + 2.15, Y0 + 3.55, '#853c24', true, 0);

  // Wooden benches + warm bollard lamps.
  addLeanBench(b, { x: -3.2, z: 10.5, y: Y0, ry: Math.PI * 0.5, length: 2.0, style: 'timber' });
  addLeanBench(b, { x: 2.6, z: 10.5, y: Y0, ry: -Math.PI * 0.5, length: 2.0, style: 'timber' });
  addLeanBench(b, { x: 9.8, z: 12.0, y: Y0, ry: 0, length: 2.0, style: 'timber' });
  addLeanBench(b, { x: -10.6, z: 11.6, y: Y0, ry: 0, length: 2.0, style: 'timber' });

  for (const [bx, bz] of [[-4.8, 6.2], [4.8, 6.2], [-5.0, 12.6], [5.0, 12.6]]) {
    addPlazaBollard(b, { x: bx, z: bz, y: Y0, h: 1.05, postHex: '#3f3b38', glowHex: '#fae2a0' });
  }

  // 5) Manicured park trees framing the museum perimeter (span ~40 x 30 m).
  addLeanPine(b, { x: -16.2, z: 11.2, y: Y0, scale: 1.02, leanX: 0.4, leanZ: -0.2, seed: 601 });
  addLeanZelkova(b, { x: 16.2, z: 11.2, y: Y0, scale: 0.96, seed: 602 });
  addLeanZelkova(b, { x: -16.4, z: -8.0, y: Y0, scale: 0.94, seed: 603 });
  addLeanPine(b, { x: 16.2, z: -8.2, y: Y0, scale: 1.00, leanX: -0.4, leanZ: 0.2, seed: 604 });

  const outRel = 'models/heroes/shared-kr-museum-art.glb';
  const stats = await exportHeritageGlb(b, {
    prefix: 'shared_kr_museum_art',
    outPath: path.join(REPO_ROOT, 'public', outRel),
  });

  return {
    variant: 'art',
    id: 'shared-kr-museum-art',
    glb: outRel,
    nameKo: '시립/도립 미술관 및 야외 조각공원',
    nameEn: 'Korean Contemporary Art Gallery and Outdoor Sculpture Park Archetype',
    repOrigin: [128.6742, 35.8266],
    notes: 'Original reusable procedural GLB archetype of a contemporary Korean municipal or provincial art museum and outdoor sculpture park, generated by scripts/gen-reusable-kr-museums.mjs. Features a deep limestone podium skirt down to -5.0 m, sculptural stacked travertine and exposed-concrete gallery boxes (13.0 m total height, ~40 x 30 m footprint), wide cantilevered bronze-fascia entrance canopy with recessed warm downlight, glowing gallery clerestory ribbons and north-light skylight monitor, shallow reflective terrace pool with stepping pads, three outdoor sculpture pedestals with minimalist bronze, travertine arch, and corten-steel forms, cedar park benches, warm bollards, and manicured trees. Shared across regional art gallery placements in scripts/regional-landmarks/reusable/museums.json (est, approxFacade, approxDims).',
    baseColl: [
      [-17.4, 16.4, -11.4, 3.2, 13.0],
      [4.8, 7.6, 8.8, 11.6, 5.2],
      [12.2, 15.0, 7.2, 9.6, 5.1],
    ],
    stats,
  };
}

// ============================================================================
// 14 Real Major Regional Korean National Museums, Science Centers, and Art Galleries
// ============================================================================
const MUSEUM_SITES = [
  {
    id: 'gyeongju-national-museum',
    name: '국립경주박물관',
    enName: 'Gyeongju National Museum',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.8294,
    lon: 129.2279,
    variant: 'national',
    ry: 0.12,
    scale: 1.08,
    exclusionRadius: 24,
  },
  {
    id: 'buyeo-national-museum',
    name: '국립부여박물관',
    enName: 'Buyeo National Museum',
    gu: '충남 부여군',
    enGu: 'Buyeo, Chungnam',
    lat: 36.2756,
    lon: 126.9188,
    variant: 'national',
    ry: -0.42,
    scale: 1.00,
    exclusionRadius: 24,
  },
  {
    id: 'gongju-national-museum',
    name: '국립공주박물관',
    enName: 'Gongju National Museum',
    gu: '충남 공주시',
    enGu: 'Gongju, Chungnam',
    lat: 36.4653,
    lon: 127.1121,
    variant: 'national',
    ry: 0.65,
    scale: 0.96,
    exclusionRadius: 24,
  },
  {
    id: 'gwangju-national-museum',
    name: '국립광주박물관',
    enName: 'Gwangju National Museum',
    gu: '광주 북구',
    enGu: 'Buk-gu, Gwangju',
    lat: 35.1890,
    lon: 126.8832,
    variant: 'national',
    ry: 2.75,
    scale: 1.04,
    exclusionRadius: 24,
  },
  {
    id: 'daegu-national-museum',
    name: '국립대구박물관',
    enName: 'Daegu National Museum',
    gu: '대구 수성구',
    enGu: 'Suseong-gu, Daegu',
    lat: 35.8458,
    lon: 128.6382,
    variant: 'national',
    ry: -1.15,
    scale: 1.02,
    exclusionRadius: 24,
  },
  {
    id: 'jeju-national-museum',
    name: '국립제주박물관',
    enName: 'Jeju National Museum',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.5137,
    lon: 126.5488,
    variant: 'national',
    ry: 3.05,
    scale: 0.98,
    exclusionRadius: 24,
  },
  {
    id: 'jeonju-national-museum',
    name: '국립전주박물관',
    enName: 'Jeonju National Museum',
    gu: '전북 전주시',
    enGu: 'Jeonju, Jeonbuk',
    lat: 35.8012,
    lon: 127.0897,
    variant: 'national',
    ry: 1.48,
    scale: 1.02,
    exclusionRadius: 24,
  },
  {
    id: 'cheongju-national-museum',
    name: '국립청주박물관',
    enName: 'Cheongju National Museum',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.6499,
    lon: 127.5125,
    variant: 'national',
    ry: -1.85,
    scale: 0.95,
    exclusionRadius: 24,
  },
  {
    id: 'chuncheon-national-museum',
    name: '국립춘천박물관',
    enName: 'Chuncheon National Museum',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.8636,
    lon: 127.7523,
    variant: 'national',
    ry: -2.40,
    scale: 0.94,
    exclusionRadius: 24,
  },
  {
    id: 'gimhae-national-museum',
    name: '국립김해박물관',
    enName: 'Gimhae National Museum',
    gu: '경남 김해시',
    enGu: 'Gimhae, Gyeongnam',
    lat: 35.2430,
    lon: 128.8737,
    variant: 'national',
    ry: 0.92,
    scale: 0.96,
    exclusionRadius: 24,
  },
  {
    id: 'daejeon-national-science-museum',
    name: '국립중앙과학관',
    enName: 'National Science Museum, Daejeon',
    gu: '대전 유성구',
    enGu: 'Yuseong-gu, Daejeon',
    lat: 36.3755,
    lon: 127.3765,
    variant: 'science',
    ry: 0.25,
    scale: 1.08,
    exclusionRadius: 24,
  },
  {
    id: 'busan-national-science-museum',
    name: '국립부산과학관',
    enName: 'Busan National Science Museum',
    gu: '부산 기장군',
    enGu: 'Gijang, Busan',
    lat: 35.2044,
    lon: 129.2127,
    variant: 'science',
    ry: -0.78,
    scale: 1.04,
    exclusionRadius: 24,
  },
  {
    id: 'busan-museum-of-contemporary-art',
    name: '부산현대미술관',
    enName: 'Museum of Contemporary Art Busan',
    gu: '부산 사하구',
    enGu: 'Saha-gu, Busan',
    lat: 35.1092,
    lon: 128.9428,
    variant: 'art',
    ry: 1.82,
    scale: 1.02,
    exclusionRadius: 24,
  },
  {
    id: 'daegu-art-museum',
    name: '대구미술관',
    enName: 'Daegu Art Museum',
    gu: '대구 수성구',
    enGu: 'Suseong-gu, Daegu',
    lat: 35.8266,
    lon: 128.6742,
    variant: 'art',
    ry: -0.55,
    scale: 1.06,
    exclusionRadius: 24,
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
  // Step 1: Build the 3 reusable museum / science / art gallery GLB archetypes.
  const built = [
    await buildNationalMuseum(),
    await buildScienceMuseum(),
    await buildArtMuseum(),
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
      `[MUS-GLB] ${a.id}: tris=${a.stats.triangles}, bytes=${a.stats.bytes} (${(a.stats.bytes / 1024).toFixed(1)} KB), `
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
  const siteXZ = MUSEUM_SITES.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));

  for (let i = 0; i < MUSEUM_SITES.length; i++) {
    const s = MUSEUM_SITES[i];
    if (seenIds.has(s.id) || existingIds.has(s.id)) {
      throw new Error(`Duplicate museum id: ${s.id}`);
    }
    if (seenNames.has(s.name) || existingNames.has(s.name)) {
      throw new Error(`Duplicate museum Korean name: ${s.name}`);
    }
    if (seenEnNames.has(s.enName)) {
      throw new Error(`Duplicate museum English name: ${s.enName}`);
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
    for (let j = i + 1; j < MUSEUM_SITES.length; j++) {
      const d = Math.hypot(x - siteXZ[j][0], z - siteXZ[j][1]);
      if (d < MIN_CLEARANCE_M) {
        throw new Error(`${s.id} is only ${d.toFixed(1)} m from ${MUSEUM_SITES[j].id} (< ${MIN_CLEARANCE_M} m)`);
      }
    }
  }

  // Step 4: Sample real Terrarium DEM elevation for all 14 museum sites.
  const demVals = sampleDemPoints(siteXZ, DEM_CACHE_DIR);
  const combinedI18n = {};
  const landmarks = [];

  for (let i = 0; i < MUSEUM_SITES.length; i++) {
    const s = MUSEUM_SITES[i];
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
      treeClear: [s.lat, s.lon, treeClearR, `지방 랜드마크 ${s.name}`],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/museums.json');
  const catalogDoc = {
    batch: 'reusable-kr-museums',
    reusable: true,
    testFile: 'tests/reusable-kr-museums.mjs',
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
  console.log(`[MUS-CAT] Wrote ${landmarks.length} museum placements -> ${path.relative(REPO_ROOT, catalogPath)}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
