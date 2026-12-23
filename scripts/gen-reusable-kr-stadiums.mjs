#!/usr/bin/env node
// Generates 3 reusable Korean regional stadium and sports park archetype GLBs,
// their CC-BY-SA-4.0 contribution manifests, and the declarative placement catalog for 13 regional stadiums.
// Zero runtime JS overhead: build-time script reusing heritage-park-kit.mjs primitives.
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
  addQuad,
  addTri,
  addBox,
  addPillar,
  addTaperedBox,
  addPolyFrustum,
  addBlob,
  addTerrainPlinthSkirt,
  latLonToXZ,
  sampleDemPoints,
  getManifestOrigin,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = process.env.TERRARIUM_CACHE || '/tmp/terrarium_reusable_stadiums';

// Plaza top sits at y = 1.0 m so placing with yOff = -1.0 aligns the stadium plaza flush with ground DEM
// while the battered concrete foundation skirt extends down to y = -4.5 m (5.5 m deep slope protection).
const PLAZA_Y = 1.0;
const SKIRT_DEPTH = 5.5; // minY = -4.5 m (<= -4.0 m)

// ============================================================================
// Shared Lean Stadium Geometry Helpers
// ============================================================================

/**
 * Push a shared-vertex smooth strip between two equal-length point arrays as an indexed mesh.
 * Shares vertices along the curve (2*n verts instead of 4*n), cutting byte size in half
 * while giving smooth architectural shading around curved stadium bowls and tracks.
 */
function addStripMesh(b, ringA, ringB, hex, { bucket = 0, closed = false, flip = false } = {}) {
  const n = Math.min(ringA.length, ringB.length);
  if (n < 2) return;
  const segCount = closed ? n : n - 1;
  const col = hexToLinear(hex);
  const vTotal = n * 2;
  const pos = new Float64Array(vTotal * 3);
  const normAcc = new Float64Array(vTotal * 3);
  const colors = new Array(vTotal * 3);
  const indices = [];

  for (let i = 0; i < n; i++) {
    const a = ringA[i];
    const pB = ringB[i];
    const ia = i * 3;
    const ib = (n + i) * 3;
    pos[ia] = a[0]; pos[ia + 1] = a[1]; pos[ia + 2] = a[2];
    pos[ib] = pB[0]; pos[ib + 1] = pB[1]; pos[ib + 2] = pB[2];
    colors[ia] = col[0]; colors[ia + 1] = col[1]; colors[ia + 2] = col[2];
    colors[ib] = col[0]; colors[ib + 1] = col[1]; colors[ib + 2] = col[2];
  }

  const accTri = (i0, i1, i2) => {
    const ax = pos[i0 * 3], ay = pos[i0 * 3 + 1], az = pos[i0 * 3 + 2];
    const bx = pos[i1 * 3], by = pos[i1 * 3 + 1], bz = pos[i1 * 3 + 2];
    const cx = pos[i2 * 3], cy = pos[i2 * 3 + 1], cz = pos[i2 * 3 + 2];
    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const acx = cx - ax, acy = cy - ay, acz = cz - az;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    for (const k of [i0, i1, i2]) {
      normAcc[k * 3] += nx;
      normAcc[k * 3 + 1] += ny;
      normAcc[k * 3 + 2] += nz;
    }
  };

  for (let i = 0; i < segCount; i++) {
    const j = (i + 1) % n;
    const a0 = i, a1 = j, b0 = n + i, b1 = n + j;
    if (flip) {
      indices.push(a0, b1, a1, a0, b0, b1);
      accTri(a0, b1, a1);
      accTri(a0, b0, b1);
    } else {
      indices.push(a0, a1, b1, a0, b1, b0);
      accTri(a0, a1, b1);
      accTri(a0, b1, b0);
    }
  }

  const normals = new Array(vTotal * 3);
  for (let k = 0; k < vTotal; k++) {
    const nn = normalizeVec3([normAcc[k * 3], normAcc[k * 3 + 1], normAcc[k * 3 + 2]]);
    normals[k * 3] = nn[0];
    normals[k * 3 + 1] = nn[1];
    normals[k * 3 + 2] = nn[2];
  }
  b.pushIndexedMesh(bucket, Array.from(pos), normals, colors, indices);
}

/**
 * Shared-vertex 4-sided structural strut (8 vertices instead of 16, halving byte footprint).
 */
function addLeanStrut(b, p0, p1, r, hex, bucket = 0) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  const len = Math.hypot(dx, dy, dz);
  if (!Number.isFinite(len) || len < 1e-4) return;
  const tx = dx / len, ty = dy / len, tz = dz / len;
  const ref = Math.abs(ty) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = normalizeVec3([ty * ref[2] - tz * ref[1], tz * ref[0] - tx * ref[2], tx * ref[1] - ty * ref[0]]);
  const v = normalizeVec3([ty * u[2] - tz * u[1], tz * u[0] - tx * u[2], tx * u[1] - ty * u[0]]);
  const dirs = [u, v, [-u[0], -u[1], -u[2]], [-v[0], -v[1], -v[2]]];
  const col = hexToLinear(hex);
  const pos = [], norm = [], cols = [], idx = [];
  for (const pt of [p0, p1]) {
    for (const d of dirs) {
      pos.push(pt[0] + d[0] * r, pt[1] + d[1] * r, pt[2] + d[2] * r);
      norm.push(d[0], d[1], d[2]);
      cols.push(col[0], col[1], col[2]);
    }
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    idx.push(i, j, 4 + j, i, 4 + j, 4 + i);
  }
  b.pushIndexedMesh(bucket, pos, norm, cols, idx);
}

/**
 * Push a shared-vertex smooth quad grid (rings[r][i]) for curved tensile roofs and stadium ovals.
 */
function addSmoothLoft(b, rings, hexes, { bucket = 0, closed = false, flip = false } = {}) {
  const nR = rings.length;
  if (nR < 2) return;
  const nP = rings[0].length;
  if (nP < 2) return;
  const segCount = closed ? nP : nP - 1;
  const vTotal = nR * nP;
  const pos = new Float64Array(vTotal * 3);
  const normAcc = new Float64Array(vTotal * 3);
  const col = new Float64Array(vTotal * 3);
  const indices = [];

  for (let r = 0; r < nR; r++) {
    const c = hexToLinear(Array.isArray(hexes) ? hexes[Math.min(r, hexes.length - 1)] : hexes);
    for (let i = 0; i < nP; i++) {
      const idx = r * nP + i;
      const p = rings[r][i];
      pos[idx * 3] = p[0];
      pos[idx * 3 + 1] = p[1];
      pos[idx * 3 + 2] = p[2];
      col[idx * 3] = c[0];
      col[idx * 3 + 1] = c[1];
      col[idx * 3 + 2] = c[2];
    }
  }

  const addTriNorm = (i0, i1, i2) => {
    const ax = pos[i0 * 3], ay = pos[i0 * 3 + 1], az = pos[i0 * 3 + 2];
    const bx = pos[i1 * 3], by = pos[i1 * 3 + 1], bz = pos[i1 * 3 + 2];
    const cx = pos[i2 * 3], cy = pos[i2 * 3 + 1], cz = pos[i2 * 3 + 2];
    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const acx = cx - ax, acy = cy - ay, acz = cz - az;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    for (const k of [i0, i1, i2]) {
      normAcc[k * 3] += nx;
      normAcc[k * 3 + 1] += ny;
      normAcc[k * 3 + 2] += nz;
    }
  };

  for (let r = 0; r < nR - 1; r++) {
    for (let i = 0; i < segCount; i++) {
      const j = (i + 1) % nP;
      const a0 = r * nP + i;
      const a1 = r * nP + j;
      const b0 = (r + 1) * nP + i;
      const b1 = (r + 1) * nP + j;
      if (flip) {
        indices.push(a0, b1, a1, a0, b0, b1);
        addTriNorm(a0, b1, a1);
        addTriNorm(a0, b0, b1);
      } else {
        indices.push(a0, a1, b1, a0, b1, b0);
        addTriNorm(a0, a1, b1);
        addTriNorm(a0, b1, b0);
      }
    }
  }

  const normals = new Array(vTotal * 3);
  for (let k = 0; k < vTotal; k++) {
    const n = normalizeVec3([normAcc[k * 3], normAcc[k * 3 + 1], normAcc[k * 3 + 2]]);
    normals[k * 3] = n[0];
    normals[k * 3 + 1] = n[1];
    normals[k * 3 + 2] = n[2];
  }
  b.pushIndexedMesh(bucket, Array.from(pos), normals, Array.from(col), indices);
}

/**
 * Sample an elliptical or circular arc in XZ at a given y.
 */
function sampleArc(cx, cz, rx, rz, y, a0, a1, segs, closed = false) {
  const pts = [];
  const count = closed ? segs : segs + 1;
  for (let i = 0; i < count; i++) {
    const t = closed ? i / segs : i / segs;
    const a = a0 + (a1 - a0) * t;
    pts.push([cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz]);
  }
  return pts;
}

/**
 * Sample a closed running-track stadium oval (two straightaways along X + two semicircular curves).
 * straightHalf is half length of straightaway; radius is curve radius from straightaway ends.
 */
function sampleStadiumOval(straightHalf, radius, y, arcSegs = 8) {
  const pts = [];
  // Right semicircle: angle -PI/2 to +PI/2 around (+straightHalf, 0)
  for (let i = 0; i <= arcSegs; i++) {
    const a = -Math.PI * 0.5 + (i / arcSegs) * Math.PI;
    pts.push([straightHalf + Math.cos(a) * radius, y, Math.sin(a) * radius]);
  }
  // Left semicircle: angle +PI/2 to +3*PI/2 around (-straightHalf, 0)
  for (let i = 0; i <= arcSegs; i++) {
    const a = Math.PI * 0.5 + (i / arcSegs) * Math.PI;
    pts.push([-straightHalf + Math.cos(a) * radius, y, Math.sin(a) * radius]);
  }
  return pts;
}

/**
 * Lean sculpted Korean park tree (tapered 4-sided trunk + single sub=0 organic foliage crown).
 * Keeps triangle and byte count ultra-lean while preserving organic park canopy silhouette.
 */
function addLeanParkTree(b, x, z, y, scale = 1.0, seed = 1, kind = 'zelkova') {
  const s = scale;
  const trunkH = (kind === 'pine' ? 2.4 : 2.1) * s;
  addLeanStrut(b, [x, y - 0.1, z], [x, y + trunkH, z], 0.22 * s, kind === 'pine' ? PALETTE.pineBarkBase : '#5c4b3d', 0);
  if (kind === 'pine') {
    addBlob(b, {
      x, y: y + trunkH + 1.05 * s, z,
      rx: 2.35 * s, ry: 1.05 * s, rz: 2.25 * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.14, sub: 0, flattenBottom: 0.65, seed,
    });
  } else {
    addBlob(b, {
      x, y: y + trunkH + 1.65 * s, z,
      rx: 2.55 * s, ry: 1.85 * s, rz: 2.45 * s,
      shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
      jit: 0.15, sub: 0, flattenBottom: 0.72, seed,
    });
  }
}

/**
 * Tall cantilevered Korean stadium floodlight tower with tapered steel mast, angled arm,
 * structural back brace, and bright warm-white emissive lamp array aimed toward the field.
 */
function addFloodlightTower(b, {
  x, z, yBase = PLAZA_Y, yTop = 38.0,
  aimX = 0, aimZ = 0,
  headW = 7.4, headH = 4.6,
  mastHex = '#c9ced6', frameHex = '#464e59', lampHex = '#fff5d8',
} = {}) {
  const dx = aimX - x;
  const dz = aimZ - z;
  const dist = Math.hypot(dx, dz) || 1;
  const fx = dx / dist; // unit vector toward field
  const fz = dz / dist;
  const rx = -fz;       // perpendicular right vector
  const rz = fx;

  const yNeck = yTop - headH * 0.85;
  const cant = 3.2;

  // Concrete footing pedestal
  addTaperedBox(b, x - 1.5, x + 1.5, z - 1.5, z + 1.5, x - 1.0, x + 1.0, z - 1.0, z + 1.0, yBase, yBase + 2.4, '#8d8a82', true, 0);

  // Tapered main steel mast
  addPolyFrustum(b, {
    cx: x, cz: z,
    y0: yBase + 2.2, y1: yNeck,
    r0: 0.88, r1: 0.42,
    sides: 4,
    hex: mastHex, altHex: '#b4bac4',
    capTop: true, capBot: false,
  });

  // Cantilevered steel neck + twin diagonal truss braces
  const headCx = x + fx * cant;
  const headCz = z + fz * cant;
  const headMidY = yTop - headH * 0.45;
  addLeanStrut(b, [x, yNeck, z], [headCx, headMidY, headCz], 0.34, frameHex, 0);
  addLeanStrut(b, [x, yNeck - 3.6, z], [headCx, headMidY - 0.8, headCz], 0.22, mastHex, 0);
  addLeanStrut(b, [x - fx * 0.4, yNeck - 0.3, z - fz * 0.4], [headCx + rx * (headW * 0.34), headMidY, headCz + rz * (headW * 0.34)], 0.16, mastHex, 0);
  addLeanStrut(b, [x - fx * 0.4, yNeck - 0.3, z - fz * 0.4], [headCx - rx * (headW * 0.34), headMidY, headCz - rz * (headW * 0.34)], 0.16, mastHex, 0);

  // Angled rectangular floodlight backing housing + bright warm-white emissive lamp face
  const hw = headW * 0.5;
  const hh = headH * 0.5;
  const tilt = 0.24; // tilt top slightly forward toward field
  const topF = fx * (tilt * hh);
  const topFz = fz * (tilt * hh);
  const backShift = -0.55;

  const front = [
    [headCx - rx * hw - topF, yTop - headH, headCz - rz * hw - topFz],
    [headCx + rx * hw - topF, yTop - headH, headCz + rz * hw - topFz],
    [headCx + rx * hw + topF, yTop,         headCz + rz * hw + topFz],
    [headCx - rx * hw + topF, yTop,         headCz - rz * hw + topFz],
  ];
  const back = front.map(p => [p[0] + fx * backShift, p[1], p[2] + fz * backShift]);

  // Backing dark steel housing (back + 4 rims)
  addQuad(b, back[1], back[0], back[3], back[2], frameHex, 0);
  addQuad(b, back[0], front[0], front[3], back[3], frameHex, 0);
  addQuad(b, front[1], back[1], back[2], front[2], frameHex, 0);
  addQuad(b, front[3], front[2], back[2], back[3], frameHex, 0);
  addQuad(b, back[0], back[1], front[1], front[0], frameHex, 0);

  // Emissive lamp array face (inset slightly in front)
  const lampPts = front.map(p => [p[0] + fx * 0.08, p[1], p[2] + fz * 0.08]);
  addQuad(b, lampPts[0], lampPts[1], lampPts[2], lampPts[3], lampHex, BUCKET.GLOW);
}

/**
 * Concrete entrance staircase rising from y0 to y1 along +/-Z.
 */
function addEntranceStairs(b, { cx = 0, zInner, zOuter, halfW = 8.0, y0 = PLAZA_Y, y1 = PLAZA_Y + 2.2, steps = 4, hex = '#c8c5bd' } = {}) {
  const dir = zOuter > zInner ? 1 : -1;
  const dz = Math.abs(zOuter - zInner) / steps;
  for (let i = 0; i < steps; i++) {
    const sy1 = y1 - (i / steps) * (y1 - y0);
    const za = zInner + dir * i * dz;
    const zb = zInner + dir * (i + 1) * dz;
    addBox(b, cx - halfW, cx + halfW, y0, sy1, Math.min(za, zb), Math.max(za, zb), i % 2 === 0 ? hex : '#bebbb3', 0);
  }
}

// ============================================================================
// Archetype 1: Korean Pro Baseball Stadium & Sports Park (shared-kr-stadium-baseball)
// Footprint ~110 m x 110 m, height 38.0 m, minY = -4.5 m, 2 draw calls
// ============================================================================
function buildBaseballStadium() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.08 },
    emissive: [0.95, 0.90, 0.74],
    seed: 7101,
  });

  // 1) Deep concrete plaza plinth & battered slope skirt (span ~110 x 110 m, minY = -4.5 m)
  addTerrainPlinthSkirt(b, {
    x0: -54.5, x1: 54.5, z0: -54.5, z1: 54.5,
    topY: PLAZA_Y, skirtDepth: SKIRT_DEPTH,
    topHex: '#b9b6ae', sideHex: '#73706a', copingHex: '#9d9a92',
    batter: 0.45, courses: 2,
  });

  // Warm granite exterior plaza walkways
  addQuad(b, [-10, PLAZA_Y + 0.04, 54.5], [10, PLAZA_Y + 0.04, 54.5], [10, PLAZA_Y + 0.04, 38], [-10, PLAZA_Y + 0.04, 38], '#c9c3b6', 0);
  addQuad(b, [-54.5, PLAZA_Y + 0.04, 14], [54.5, PLAZA_Y + 0.04, 14], [54.5, PLAZA_Y + 0.04, 4], [-54.5, PLAZA_Y + 0.04, 4], '#c5bfb3', 0);

  // 2) Baseball Playing Field (home plate at (0, +23), outfield opening toward -Z)
  const homeX = 0;
  const homeZ = 23.0;
  const yField = PLAZA_Y + 0.12;
  const outfieldR = 52.0;
  const warnR = 48.0;
  const fieldSegs = 12;
  const aLeft = -Math.PI * 0.75;  // -135 deg (-X, -Z)
  const aRight = -Math.PI * 0.25; // -45 deg (+X, -Z)

  // Emerald outfield mowed grass fan + ochre warning track
  for (let i = 0; i < fieldSegs; i++) {
    const a0 = aLeft + (i / fieldSegs) * (aRight - aLeft);
    const a1 = aLeft + ((i + 1) / fieldSegs) * (aRight - aLeft);
    const pWarn0 = [homeX + Math.cos(a0) * warnR, yField, homeZ + Math.sin(a0) * warnR];
    const pWarn1 = [homeX + Math.cos(a1) * warnR, yField, homeZ + Math.sin(a1) * warnR];
    const pOut0 = [homeX + Math.cos(a0) * outfieldR, yField, homeZ + Math.sin(a0) * outfieldR];
    const pOut1 = [homeX + Math.cos(a1) * outfieldR, yField, homeZ + Math.sin(a1) * outfieldR];
    const grassHex = i % 2 === 0 ? '#2b6f37' : '#347d41';
    addTri(b, [homeX, yField, homeZ], pWarn1, pWarn0, grassHex, 0);
    addQuad(b, pWarn0, pWarn1, pOut1, pOut0, '#b57b4c', 0);
  }

  // Foul territory emerald apron around home plate & 1st/3rd baselines
  addQuad(b, [-18, yField - 0.01, 29], [18, yField - 0.01, 29], [37, yField - 0.01, -13], [-37, yField - 0.01, -13], '#2a6835', 0);

  // Warm ochre infield clay arc + emerald inner diamond + pitcher mound
  const yClay = yField + 0.04;
  const infieldR = 23.5;
  for (let i = 0; i < 8; i++) {
    const a0 = aLeft - 0.08 + (i / 8) * (aRight - aLeft + 0.16);
    const a1 = aLeft - 0.08 + ((i + 1) / 8) * (aRight - aLeft + 0.16);
    addTri(
      b,
      [homeX, yClay, homeZ + 2.2],
      [homeX + Math.cos(a1) * infieldR, yClay, homeZ + Math.sin(a1) * infieldR],
      [homeX + Math.cos(a0) * infieldR, yClay, homeZ + Math.sin(a0) * infieldR],
      '#c28653', 0
    );
  }
  // Inner emerald infield diamond grass
  const dCenterZ = homeZ - 11.2;
  const dHalf = 7.4;
  addQuad(
    b,
    [0, yClay + 0.03, dCenterZ + dHalf],
    [dHalf, yClay + 0.03, dCenterZ],
    [0, yClay + 0.03, dCenterZ - dHalf],
    [-dHalf, yClay + 0.03, dCenterZ],
    '#347e42', 0
  );
  // Pitcher's mound
  addPolyFrustum(b, {
    cx: 0, cz: dCenterZ, y0: yClay + 0.02, y1: yClay + 0.34,
    r0: 2.2, r1: 0.75, sides: 8, hex: '#ca8f5c', capTop: true,
  });
  // Crisp white foul lines and home plate
  addQuad(b, [-0.25, yClay + 0.05, homeZ], [0.25, yClay + 0.05, homeZ], [-36.2, yClay + 0.05, homeZ - 36.2], [-36.8, yClay + 0.05, homeZ - 35.6], '#f2f0e8', 0);
  addQuad(b, [-0.25, yClay + 0.05, homeZ], [0.25, yClay + 0.05, homeZ], [36.8, yClay + 0.05, homeZ - 35.6], [36.2, yClay + 0.05, homeZ - 36.2], '#f2f0e8', 0);
  // Yellow foul poles
  addPolyFrustum(b, { cx: -36.5, cz: homeZ - 36.0, y0: yField, y1: yField + 14.5, r0: 0.24, r1: 0.16, sides: 4, hex: '#e8bf38' });
  addPolyFrustum(b, { cx: 36.5, cz: homeZ - 36.0, y0: yField, y1: yField + 14.5, r0: 0.24, r1: 0.16, sides: 4, hex: '#e8bf38' });

  // Curved outfield padded fence wall + yellow home-run rail
  const fenceBot = sampleArc(homeX, homeZ, outfieldR, outfieldR, yField, aLeft, aRight, 12);
  const fenceTop = sampleArc(homeX, homeZ, outfieldR, outfieldR, yField + 2.8, aLeft, aRight, 12);
  const railTop = sampleArc(homeX, homeZ, outfieldR + 0.35, outfieldR + 0.35, yField + 3.1, aLeft, aRight, 12);
  addStripMesh(b, fenceBot, fenceTop, '#1c4435', { flip: true });
  addStripMesh(b, fenceTop, railTop, '#e3b838', { flip: true });

  // 3) Iconic Curved Horseshoe Spectator Bowl (centered at (0, +8), wrapping from RF around Home to LF)
  const bowlCx = 0;
  const bowlCz = 8.0;
  const hSegs = 16;
  const ha0 = -0.34;        // right-field corner
  const ha1 = Math.PI + 0.34; // left-field corner

  // Lower seating bowl (3 stepped civic seat bands sloping up to concourse)
  const lRing0 = sampleArc(bowlCx, bowlCz, 25.0, 22.5, PLAZA_Y + 1.8, ha0, ha1, hSegs);
  const lRing1 = sampleArc(bowlCx, bowlCz, 30.0, 27.0, PLAZA_Y + 4.8, ha0, ha1, hSegs);
  const lRing2 = sampleArc(bowlCx, bowlCz, 34.5, 31.0, PLAZA_Y + 7.6, ha0, ha1, hSegs);
  const lRing3 = sampleArc(bowlCx, bowlCz, 38.0, 34.5, PLAZA_Y + 9.8, ha0, ha1, hSegs);
  // Front field retainer wall
  const lWall0 = sampleArc(bowlCx, bowlCz, 25.0, 22.5, PLAZA_Y, ha0, ha1, hSegs);
  addStripMesh(b, lWall0, lRing0, '#8d8a83', { flip: true });
  addStripMesh(b, lRing0, lRing1, '#2b578e', { flip: true });
  addStripMesh(b, lRing1, lRing2, '#a73733', { flip: true });
  addStripMesh(b, lRing2, lRing3, '#2f6196', { flip: true });

  // Exterior curved concrete concourse shell + warm glowing concourse gallery band
  const extBot = sampleArc(bowlCx, bowlCz, 46.5, 42.5, PLAZA_Y, ha0, ha1, hSegs);
  const extGlowBot = sampleArc(bowlCx, bowlCz, 46.3, 42.3, PLAZA_Y + 5.8, ha0, ha1, hSegs);
  const extGlowTop = sampleArc(bowlCx, bowlCz, 46.3, 42.3, PLAZA_Y + 8.0, ha0, ha1, hSegs);
  const extTop = sampleArc(bowlCx, bowlCz, 46.8, 42.8, PLAZA_Y + 15.2, ha0, ha1, hSegs);
  addStripMesh(b, extBot, extGlowBot, '#d4d1c9', { flip: false });
  addStripMesh(b, extGlowBot, extGlowTop, '#ffe3a8', { bucket: BUCKET.GLOW, flip: false });
  addStripMesh(b, extGlowTop, extTop, '#c9c6be', { flip: false });

  // Concourse top deck sealing gap between lower bowl & exterior wall
  addStripMesh(b, lRing3, extTop, '#aba8a0', { flip: true });

  // Projecting vertical concrete structural fins around exterior horseshoe facade
  for (let i = 0; i <= 10; i++) {
    const a = ha0 + (i / 10) * (ha1 - ha0);
    const fx = bowlCx + Math.cos(a) * 47.0;
    const fz = bowlCz + Math.sin(a) * 43.0;
    addLeanStrut(b, [fx, PLAZA_Y, fz], [fx, PLAZA_Y + 16.0, fz], 0.72, '#b6b3ab', 0);
  }

  // Upper deck + skybox press gallery (wrapping home plate & 1st/3rd baselines)
  const uSegs = 12;
  const ua0 = 0.22;
  const ua1 = Math.PI - 0.22;
  const skyBot = sampleArc(bowlCx, bowlCz, 36.5, 33.2, PLAZA_Y + 9.8, ua0, ua1, uSegs);
  const skyTop = sampleArc(bowlCx, bowlCz, 36.2, 32.8, PLAZA_Y + 12.6, ua0, ua1, uSegs);
  const uSeat0 = sampleArc(bowlCx, bowlCz, 35.5, 32.0, PLAZA_Y + 12.8, ua0, ua1, uSegs);
  const uSeat1 = sampleArc(bowlCx, bowlCz, 41.2, 37.5, PLAZA_Y + 16.8, ua0, ua1, uSegs);
  const uSeat2 = sampleArc(bowlCx, bowlCz, 46.2, 42.2, PLAZA_Y + 20.6, ua0, ua1, uSegs);
  const uBackTop = sampleArc(bowlCx, bowlCz, 47.0, 43.0, PLAZA_Y + 21.6, ua0, ua1, uSegs);
  const uBackBot = sampleArc(bowlCx, bowlCz, 46.8, 42.8, PLAZA_Y + 15.2, ua0, ua1, uSegs);
  addStripMesh(b, skyBot, skyTop, '#f5d999', { bucket: BUCKET.GLOW, flip: true });
  addStripMesh(b, uSeat0, uSeat1, '#294c7a', { flip: true });
  addStripMesh(b, uSeat1, uSeat2, '#3a6294', { flip: true });
  addStripMesh(b, uBackBot, uBackTop, '#d8d6cf', { flip: false });

  // Sculpted cantilevered white/silver horseshoe roof canopy + inclined raker struts + inner night light strip
  const cOuter = sampleArc(bowlCx, bowlCz, 48.2, 44.2, PLAZA_Y + 24.4, ua0 - 0.06, ua1 + 0.06, uSegs);
  const cMid = sampleArc(bowlCx, bowlCz, 39.5, 35.8, PLAZA_Y + 25.4, ua0 - 0.06, ua1 + 0.06, uSegs);
  const cInner = sampleArc(bowlCx, bowlCz, 31.2, 27.8, PLAZA_Y + 23.6, ua0 - 0.06, ua1 + 0.06, uSegs);
  const cLip = sampleArc(bowlCx, bowlCz, 31.2, 27.8, PLAZA_Y + 22.8, ua0 - 0.06, ua1 + 0.06, uSegs);
  addSmoothLoft(b, [cOuter, cMid, cInner], ['#e6e9ee', '#f3f5f8', '#dce1e8'], { flip: true });
  addStripMesh(b, cInner, cLip, '#fff0c8', { bucket: BUCKET.GLOW, flip: false });

  for (let i = 0; i <= 8; i++) {
    const a = ua0 + (i / 8) * (ua1 - ua0);
    const pBot = [bowlCx + Math.cos(a) * 46.6, PLAZA_Y + 20.6, bowlCz + Math.sin(a) * 42.6];
    const pTop = [bowlCx + Math.cos(a) * 44.5, PLAZA_Y + 24.7, bowlCz + Math.sin(a) * 40.5];
    const pTip = [bowlCx + Math.cos(a) * 33.5, PLAZA_Y + 24.0, bowlCz + Math.sin(a) * 30.0];
    addLeanStrut(b, pBot, pTop, 0.34, '#6b737e', 0);
    addLeanStrut(b, pTop, pTip, 0.24, '#8b949e', 0);
  }

  // Home & away dugouts along 1st and 3rd base lines
  addBox(b, -18.5, -13.5, PLAZA_Y, PLAZA_Y + 2.4, 12.0, 20.0, '#44505e', 0);
  addBox(b, 13.5, 18.5, PLAZA_Y, PLAZA_Y + 2.4, 12.0, 20.0, '#44505e', 0);

  // 4) Outfield Pavilion Bleachers flanking center field
  for (const [aStart, aEnd] of [[-2.42, -1.86], [-1.28, -0.72]]) {
    const ob0 = sampleArc(homeX, homeZ, 52.8, 52.8, PLAZA_Y + 2.2, aStart, aEnd, 5);
    const ob1 = sampleArc(homeX, homeZ, 61.5, 61.5, PLAZA_Y + 8.5, aStart, aEnd, 5);
    const obBack = sampleArc(homeX, homeZ, 62.5, 62.5, PLAZA_Y, aStart, aEnd, 5);
    const obBackTop = sampleArc(homeX, homeZ, 62.5, 62.5, PLAZA_Y + 8.5, aStart, aEnd, 5);
    addStripMesh(b, ob0, ob1, '#3d7b47', { flip: true });
    addStripMesh(b, obBack, obBackTop, '#c7c4bc', { flip: false });
  }

  // 5) Towering Central LED Scoreboard behind center field (z = -43, rising to y = 26.5 m)
  const sbZ = -43.5;
  // Twin monumental gantry columns + base structure
  addBox(b, -14.5, 14.5, PLAZA_Y, PLAZA_Y + 9.2, sbZ - 2.6, sbZ + 1.4, '#c2bfb7', 0);
  addBox(b, -12.8, -10.4, PLAZA_Y + 9.0, PLAZA_Y + 23.5, sbZ - 2.0, sbZ + 0.6, '#39414c', 0);
  addBox(b, 10.4, 12.8, PLAZA_Y + 9.0, PLAZA_Y + 23.5, sbZ - 2.0, sbZ + 0.6, '#39414c', 0);
  // Scoreboard dark steel chassis + crowning arch bar
  addBox(b, -15.6, 15.6, PLAZA_Y + 10.2, PLAZA_Y + 23.8, sbZ - 1.6, sbZ + 1.0, '#242a33', 0);
  addTaperedBox(b, -15.8, 15.8, sbZ - 1.4, sbZ + 1.0, -10.5, 10.5, sbZ - 1.1, sbZ + 0.8, PLAZA_Y + 23.8, PLAZA_Y + 26.0, '#3a4656', true, 0);
  // Giant glowing LED scoreboard face (cool-cyan main display + warm gold header strip)
  addQuad(b, [-14.2, PLAZA_Y + 11.4, sbZ + 1.08], [14.2, PLAZA_Y + 11.4, sbZ + 1.08], [14.2, PLAZA_Y + 20.6, sbZ + 1.08], [-14.2, PLAZA_Y + 20.6, sbZ + 1.08], '#d4eeff', BUCKET.GLOW);
  addQuad(b, [-14.2, PLAZA_Y + 20.9, sbZ + 1.08], [14.2, PLAZA_Y + 20.9, sbZ + 1.08], [14.2, PLAZA_Y + 22.8, sbZ + 1.08], [-14.2, PLAZA_Y + 22.8, sbZ + 1.08], '#ffe39c', BUCKET.GLOW);

  // 6) 4 Tall Cantilevered Stadium Floodlight Towers (reaching exact maxY = 38.0 m)
  const towers = [
    { x: -36.5, z: -34.5 },
    { x:  36.5, z: -34.5 },
    { x: -46.5, z:  22.0 },
    { x:  46.5, z:  22.0 },
  ];
  for (const t of towers) {
    addFloodlightTower(b, {
      x: t.x, z: t.z, yBase: PLAZA_Y, yTop: 38.0,
      aimX: 0, aimZ: 4.0,
      headW: 7.6, headH: 4.8,
    });
  }

  // 7) South Main Entrance Pavilion Canopy & Stairs + Perimeter Park Trees
  addEntranceStairs(b, { cx: 0, zInner: 49.5, zOuter: 54.0, halfW: 9.0, y0: PLAZA_Y, y1: PLAZA_Y + 2.0, steps: 4 });
  addBox(b, -9.5, 9.5, PLAZA_Y + 5.4, PLAZA_Y + 6.4, 49.0, 53.6, '#e5e7ec', 0);
  addPillar(b, -8.5, -7.7, PLAZA_Y, PLAZA_Y + 5.4, 52.2, 53.0, '#727a84', 0);
  addPillar(b, 7.7, 8.5, PLAZA_Y, PLAZA_Y + 5.4, 52.2, 53.0, '#727a84', 0);

  const treeCoords = [
    [-50, -49, 1.15, 'pine'], [-26, -50, 1.05, 'zelkova'], [26, -50, 1.10, 'zelkova'], [50, -49, 1.15, 'pine'],
    [-51, -18, 1.00, 'zelkova'], [51, -18, 1.05, 'zelkova'],
    [-50,  46, 1.12, 'zelkova'], [-22,  50, 1.00, 'pine'], [22,  50, 1.00, 'pine'], [50,  46, 1.12, 'zelkova'],
  ];
  treeCoords.forEach(([tx, tz, sc, kind], idx) => {
    addLeanParkTree(b, tx, tz, PLAZA_Y, sc, 7110 + idx * 17, kind);
  });

  // Walkable flanking collision boxes covering grandstands & scoreboard while leaving center field & outer plaza navigable
  const coll = [
    [-47, -28, -4, 34, 24],  // 3rd-base / west horseshoe grandstand
    [ 28,  47, -4, 34, 24],  // 1st-base / east horseshoe grandstand
    [-34,  34, 32, 50, 25],  // home-plate south main grandstand
    [-16,  16, -46, -40, 26], // center-field scoreboard gantry
  ];

  return { b, coll };
}

// ============================================================================
// Archetype 2: Korean World Cup Stadium & Sports Plaza (shared-kr-stadium-worldcup)
// Footprint ~125 m x 105 m, height 42.0 m, minY = -4.5 m, 2 draw calls
// ============================================================================
function buildWorldCupStadium() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.12 },
    emissive: [0.96, 0.92, 0.80],
    seed: 7201,
  });

  // 1) Deep concrete terrace plinth & slope skirt (span ~125 x 105 m, minY = -4.5 m)
  addTerrainPlinthSkirt(b, {
    x0: -62.0, x1: 62.0, z0: -52.0, z1: 52.0,
    topY: PLAZA_Y, skirtDepth: SKIRT_DEPTH,
    topHex: '#bebbb3', sideHex: '#75726c', copingHex: '#a3a098',
    batter: 0.45, courses: 2,
  });

  // Monumental pedestrian plaza approaches (N/S/E/W)
  addQuad(b, [-12, PLAZA_Y + 0.04, 52.0], [12, PLAZA_Y + 0.04, 52.0], [12, PLAZA_Y + 0.04, -52.0], [-12, PLAZA_Y + 0.04, -52.0], '#cec9bd', 0);
  addQuad(b, [-62.0, PLAZA_Y + 0.04, 9], [62.0, PLAZA_Y + 0.04, 9], [62.0, PLAZA_Y + 0.04, -9], [-62.0, PLAZA_Y + 0.04, -9], '#c9c4b8', 0);

  // 2) Regulation Football Pitch (long axis along X)
  const yField = PLAZA_Y + 0.12;
  // Synthetic slate-blue perimeter apron inside the oval
  const apronSegs = 24;
  const apronRing = sampleArc(0, 0, 38.0, 27.0, yField - 0.02, 0, Math.PI * 2, apronSegs, true);
  for (let i = 0; i < apronSegs; i++) {
    const j = (i + 1) % apronSegs;
    addTri(b, [0, yField - 0.02, 0], apronRing[j], apronRing[i], '#3d5967', 0);
  }

  // Alternating mowed emerald grass stripes
  const stripes = 8;
  const px0 = -32.0, px1 = 32.0, pz0 = -20.0, pz1 = 20.0;
  const sw = (px1 - px0) / stripes;
  for (let i = 0; i < stripes; i++) {
    const xa = px0 + i * sw;
    const xb = xa + sw;
    addQuad(b, [xa, yField, pz1], [xb, yField, pz1], [xb, yField, pz0], [xa, yField, pz0], i % 2 === 0 ? '#2c7338' : '#368443', 0);
  }

  // Crisp white touchlines, halfway line, penalty boxes, center circle, and goal frames
  const yLine = yField + 0.04;
  const lw = 0.42;
  addQuad(b, [px0, yLine, pz1], [px1, yLine, pz1], [px1, yLine, pz1 - lw], [px0, yLine, pz1 - lw], '#f4f3ec', 0);
  addQuad(b, [px0, yLine, pz0 + lw], [px1, yLine, pz0 + lw], [px1, yLine, pz0], [px0, yLine, pz0], '#f4f3ec', 0);
  addQuad(b, [px0, yLine, pz1], [px0 + lw, yLine, pz1], [px0 + lw, yLine, pz0], [px0, yLine, pz0], '#f4f3ec', 0);
  addQuad(b, [px1 - lw, yLine, pz1], [px1, yLine, pz1], [px1, yLine, pz0], [px1 - lw, yLine, pz0], '#f4f3ec', 0);
  addQuad(b, [-lw * 0.5, yLine, pz1], [lw * 0.5, yLine, pz1], [lw * 0.5, yLine, pz0], [-lw * 0.5, yLine, pz0], '#f4f3ec', 0);

  // Center circle ring
  const cIn = sampleArc(0, 0, 5.2, 5.2, yLine, 0, Math.PI * 2, 14, true);
  const cOut = sampleArc(0, 0, 5.65, 5.65, yLine, 0, Math.PI * 2, 14, true);
  addStripMesh(b, cIn, cOut, '#f4f3ec', { closed: true, flip: true });

  // Penalty boxes & goal frames on East & West ends
  for (const sgn of [-1, 1]) {
    const gx = sgn * 32.0;
    const bx = sgn * 22.0;
    const xa = Math.min(gx, bx), xb = Math.max(gx, bx);
    addQuad(b, [xa, yLine, 10.5], [xb, yLine, 10.5], [xb, yLine, 10.5 - lw], [xa, yLine, 10.5 - lw], '#f4f3ec', 0);
    addQuad(b, [xa, yLine, -10.5 + lw], [xb, yLine, -10.5 + lw], [xb, yLine, -10.5], [xa, yLine, -10.5], '#f4f3ec', 0);
    addQuad(b, [bx - lw * 0.5, yLine, 10.5], [bx + lw * 0.5, yLine, 10.5], [bx + lw * 0.5, yLine, -10.5], [bx - lw * 0.5, yLine, -10.5], '#f4f3ec', 0);
    // Goal posts & crossbar
    const goalX = sgn * 32.4;
    addBox(b, goalX - 0.16, goalX + 0.16, yField, yField + 2.4, -3.6, -3.3, '#f4f5f7', 0);
    addBox(b, goalX - 0.16, goalX + 0.16, yField, yField + 2.4, 3.3, 3.6, '#f4f5f7', 0);
    addBox(b, goalX - 0.16, goalX + 0.16, yField + 2.2, yField + 2.5, -3.6, 3.6, '#f4f5f7', 0);
  }

  // 3) Monumental Oval Bowl & Illuminated Concourse Facade (24-segment closed ellipse)
  const oSegs = 24;
  const fRetBot = sampleArc(0, 0, 36.8, 25.8, PLAZA_Y, 0, Math.PI * 2, oSegs, true);
  const fRetTop = sampleArc(0, 0, 36.8, 25.8, PLAZA_Y + 2.0, 0, Math.PI * 2, oSegs, true);
  const lSeatMid = sampleArc(0, 0, 41.8, 30.2, PLAZA_Y + 6.4, 0, Math.PI * 2, oSegs, true);
  const lSeatTop = sampleArc(0, 0, 46.2, 34.2, PLAZA_Y + 10.8, 0, Math.PI * 2, oSegs, true);
  const vipTop = sampleArc(0, 0, 45.8, 33.8, PLAZA_Y + 13.0, 0, Math.PI * 2, oSegs, true);
  const uSeatMid = sampleArc(0, 0, 49.8, 37.5, PLAZA_Y + 17.6, 0, Math.PI * 2, oSegs, true);
  const uSeatTop = sampleArc(0, 0, 53.5, 40.8, PLAZA_Y + 22.0, 0, Math.PI * 2, oSegs, true);

  addSmoothLoft(
    b,
    [fRetBot, fRetTop, lSeatMid, lSeatTop, vipTop, uSeatMid, uSeatTop],
    ['#8e8c85', '#2a5a96', '#a63438', '#2c3948', '#2d5c94', '#3d699c', '#537ca8'],
    { closed: true, flip: true }
  );

  // Exterior sculpted concrete & illuminated concourse facade ring
  const eBot = sampleArc(0, 0, 54.4, 41.6, PLAZA_Y, 0, Math.PI * 2, oSegs, true);
  const eBandBot = sampleArc(0, 0, 54.8, 42.0, PLAZA_Y + 10.6, 0, Math.PI * 2, oSegs, true);
  const eBandTop = sampleArc(0, 0, 54.8, 42.0, PLAZA_Y + 14.0, 0, Math.PI * 2, oSegs, true);
  const eTop = sampleArc(0, 0, 54.2, 41.4, PLAZA_Y + 22.0, 0, Math.PI * 2, oSegs, true);
  addStripMesh(b, eBot, eBandBot, '#d5d2ca', { closed: true, flip: false });
  addStripMesh(b, eBandBot, eBandTop, '#ffe7b4', { bucket: BUCKET.GLOW, closed: true, flip: false });
  addStripMesh(b, eBandTop, eTop, '#cfd4dc', { closed: true, flip: false });
  // Rim cap
  addStripMesh(b, uSeatTop, eTop, '#b7bcc4', { closed: true, flip: true });

  // 16 exterior angled structural concrete fin buttresses around the oval
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const p0 = [Math.cos(a) * 55.6, PLAZA_Y, Math.sin(a) * 42.8];
    const p1 = [Math.cos(a) * 54.6, PLAZA_Y + 22.2, Math.sin(a) * 41.8];
    addLeanStrut(b, p0, p1, 0.58, '#b5b8bf', 0);
  }

  // Twin East/West LED stadium scoreboards tucked above the end bowls
  for (const sgn of [-1, 1]) {
    const sx = sgn * 48.2;
    addBox(b, sx - 0.8, sx + 0.8, PLAZA_Y + 15.8, PLAZA_Y + 21.8, -8.5, 8.5, '#252c36', 0);
    const fx = sx - sgn * 0.88;
    if (sgn > 0) {
      addQuad(b, [fx, PLAZA_Y + 16.4, -7.8], [fx, PLAZA_Y + 16.4, 7.8], [fx, PLAZA_Y + 21.2, 7.8], [fx, PLAZA_Y + 21.2, -7.8], '#d8f1ff', BUCKET.GLOW);
    } else {
      addQuad(b, [fx, PLAZA_Y + 16.4, 7.8], [fx, PLAZA_Y + 16.4, -7.8], [fx, PLAZA_Y + 21.2, -7.8], [fx, PLAZA_Y + 21.2, 7.8], '#d8f1ff', BUCKET.GLOW);
    }
  }

  // 4) Sculpted Curving White Tensile Membrane Canopy Wings (한국 월드컵경기장 특유의 막구조 지붕)
  const rOuter = [];
  const rCrown = [];
  const rInner = [];
  const rGlowLip = [];
  for (let i = 0; i < oSegs; i++) {
    const a = (i / oSegs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const wingWave = sa * sa; // peaks over North & South grandstands, dips gracefully over East & West ends
    const yOut = PLAZA_Y + 22.8 + 4.8 * wingWave;
    const yMid = PLAZA_Y + 25.4 + 8.6 * wingWave;
    const yIn = PLAZA_Y + 23.6 + 6.4 * wingWave;
    rOuter.push([ca * 57.2, yOut, sa * 44.6]);
    rCrown.push([ca * 45.2, yMid, sa * 33.4]);
    rInner.push([ca * 33.0, yIn, sa * 21.2]);
    rGlowLip.push([ca * 33.0, yIn - 0.85, sa * 21.2]);
  }
  addSmoothLoft(b, [rOuter, rCrown, rInner], ['#e3e8ef', '#f6f8fa', '#d8dfe8'], { closed: true, flip: true });
  // Glowing inner pitch-lighting oculus ring
  addStripMesh(b, rInner, rGlowLip, '#fff3d2', { bucket: BUCKET.GLOW, closed: true, flip: false });

  // Structural white/silver steel membrane arch ribs every 2nd segment
  for (let i = 0; i < oSegs; i += 2) {
    addLeanStrut(b, rOuter[i], rCrown[i], 0.30, '#8d96a3', 0);
    addLeanStrut(b, rCrown[i], rInner[i], 0.24, '#9aa3b0', 0);
  }

  // 5) 4 Monumental Inclined Steel Truss Masts + Tension Cables (reaching exact maxY = 42.0 m)
  const mastSpecs = [
    { x: -21.0, z:  44.8, sgnZ:  1 },
    { x:  21.0, z:  44.8, sgnZ:  1 },
    { x: -21.0, z: -44.8, sgnZ: -1 },
    { x:  21.0, z: -44.8, sgnZ: -1 },
  ];
  for (const m of mastSpecs) {
    const tip = [m.x, 41.88, m.z + m.sgnZ * 3.8];
    const legL = [m.x - 2.6, PLAZA_Y, m.z + m.sgnZ * 1.4];
    const legR = [m.x + 2.6, PLAZA_Y, m.z + m.sgnZ * 1.4];
    const midL = [m.x - 1.3, 22.0, m.z + m.sgnZ * 2.6];
    const midR = [m.x + 1.3, 22.0, m.z + m.sgnZ * 2.6];
    // Concrete anchor plinth
    addBox(b, m.x - 3.4, m.x + 3.4, PLAZA_Y, PLAZA_Y + 2.2, m.z - 1.6, m.z + 3.0 * m.sgnZ, '#929089', 0);
    // Twin V-truss tapered white steel mast legs + cross-brace
    addLeanStrut(b, legL, tip, 0.56, '#dfe4ec', 0);
    addLeanStrut(b, legR, tip, 0.56, '#dfe4ec', 0);
    addLeanStrut(b, midL, midR, 0.34, '#adb5c0', 0);
    // 3 radiating tension steel cables down to the tensile roof crown
    for (const dx of [-12.0, 0.0, 12.0]) {
      const tx = m.x + dx;
      const a = Math.atan2(m.sgnZ * 33.4, tx);
      const wave = Math.sin(a) * Math.sin(a);
      const target = [Math.cos(a) * 45.2, PLAZA_Y + 25.4 + 8.6 * wave, Math.sin(a) * 33.4];
      addLeanStrut(b, tip, target, 0.14, '#7d8692', 0);
    }
  }

  // 6) North & South Entry Stairs + Perimeter Park Trees
  addEntranceStairs(b, { cx: 0, zInner: 45.0, zOuter: 51.0, halfW: 11.0, y0: PLAZA_Y, y1: PLAZA_Y + 2.4, steps: 4 });
  addEntranceStairs(b, { cx: 0, zInner: -45.0, zOuter: -51.0, halfW: 11.0, y0: PLAZA_Y, y1: PLAZA_Y + 2.4, steps: 4 });

  const treeCoords = [
    [-57, -46, 1.15, 'pine'], [-42, -47, 1.05, 'zelkova'], [42, -47, 1.05, 'zelkova'], [57, -46, 1.15, 'pine'],
    [-57, -26, 1.05, 'zelkova'], [57, -26, 1.05, 'zelkova'],
    [-57,  26, 1.05, 'zelkova'], [57,  26, 1.05, 'zelkova'],
    [-57,  46, 1.15, 'pine'], [-42,  47, 1.05, 'zelkova'], [42,  47, 1.05, 'zelkova'], [57,  46, 1.15, 'pine'],
  ];
  treeCoords.forEach(([tx, tz, sc, kind], idx) => {
    addLeanParkTree(b, tx, tz, PLAZA_Y, sc, 7210 + idx * 19, kind);
  });

  // Walkable flanking collision boxes covering the 4 oval grandstands while leaving pitch center & plaza open
  const coll = [
    [-46,  46,  27,  45, 33], // south main grandstand & canopy
    [-46,  46, -45, -27, 33], // north main grandstand & canopy
    [-56, -37, -28,  28, 25], // west end grandstand
    [ 37,  56, -28,  28, 25], // east end grandstand
  ];

  return { b, coll };
}

// ============================================================================
// Archetype 3: Korean Municipal Athletic Stadium & Civic Sports Park (shared-kr-stadium-athletic)
// Footprint ~115 m x 90 m, height 28.0 m, minY = -4.5 m, 2 draw calls
// ============================================================================
function buildAthleticStadium() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.08 },
    emissive: [0.95, 0.90, 0.74],
    seed: 7301,
  });

  // 1) Deep concrete plinth skirt & civic park terrace (span ~115 x 90 m, minY = -4.5 m)
  addTerrainPlinthSkirt(b, {
    x0: -57.0, x1: 57.0, z0: -44.5, z1: 44.5,
    topY: PLAZA_Y, skirtDepth: SKIRT_DEPTH,
    topHex: '#b9b7af', sideHex: '#73716b', copingHex: '#9d9b93',
    batter: 0.45, courses: 2,
  });

  // Civic park walkways
  addQuad(b, [-11, PLAZA_Y + 0.04, 44.5], [11, PLAZA_Y + 0.04, 44.5], [11, PLAZA_Y + 0.04, 34.0], [-11, PLAZA_Y + 0.04, 34.0], '#ccc7bb', 0);
  addQuad(b, [-57.0, PLAZA_Y + 0.04, 6], [57.0, PLAZA_Y + 0.04, 6], [57.0, PLAZA_Y + 0.04, -6], [-57.0, PLAZA_Y + 0.04, -6], '#c6c1b5', 0);

  // 2) Terracotta-Red 400 m Oval Running Track & Emerald Infield (long axis along X)
  const yField = PLAZA_Y + 0.12;
  const stH = 17.5; // half straightaway length
  const arcSegs = 8;

  const rInfield = sampleStadiumOval(stH, 14.5, yField, arcSegs);
  const rCurbOut = sampleStadiumOval(stH, 15.2, yField + 0.03, arcSegs);
  const rTrackMid1 = sampleStadiumOval(stH, 17.4, yField + 0.02, arcSegs);
  const rTrackMid2 = sampleStadiumOval(stH, 19.6, yField + 0.02, arcSegs);
  const rTrackOut = sampleStadiumOval(stH, 21.8, yField + 0.02, arcSegs);
  const rApronOut = sampleStadiumOval(stH, 23.6, yField, arcSegs);

  // Emerald infield oval + mowed pitch stripes
  for (let i = 0; i < rInfield.length; i++) {
    const j = (i + 1) % rInfield.length;
    addTri(b, [0, yField, 0], rInfield[j], rInfield[i], '#2f753a', 0);
  }
  for (let i = 0; i < 6; i++) {
    const xa = -16.5 + i * 5.5;
    const xb = xa + 5.5;
    addQuad(b, [xa, yField + 0.02, 11.5], [xb, yField + 0.02, 11.5], [xb, yField + 0.02, -11.5], [xa, yField + 0.02, -11.5], i % 2 === 0 ? '#2e7439' : '#398645', 0);
  }
  // White pitch markings inside infield
  const yLine = yField + 0.05;
  addQuad(b, [-16.5, yLine, 11.5], [16.5, yLine, 11.5], [16.5, yLine, 11.1], [-16.5, yLine, 11.1], '#f2f0e8', 0);
  addQuad(b, [-16.5, yLine, -11.1], [16.5, yLine, -11.1], [16.5, yLine, -11.5], [-16.5, yLine, -11.5], '#f2f0e8', 0);
  addQuad(b, [-0.2, yLine, 11.5], [0.2, yLine, 11.5], [0.2, yLine, -11.5], [-0.2, yLine, -11.5], '#f2f0e8', 0);

  // Inner white curb, 3 terracotta-red track lane bands, white divider lines, and outer concrete apron
  addStripMesh(b, rInfield, rCurbOut, '#e6e3da', { closed: true, flip: true });
  addStripMesh(b, rCurbOut, rTrackMid1, '#b84735', { closed: true, flip: true });
  addStripMesh(b, rTrackMid1, rTrackMid2, '#a93f2f', { closed: true, flip: true });
  addStripMesh(b, rTrackMid2, rTrackOut, '#bc4b39', { closed: true, flip: true });
  addStripMesh(b, rTrackOut, rApronOut, '#9c9a92', { closed: true, flip: true });

  // Crisp white track lane lines on inner/mid/outer lane boundaries
  for (const laneR of [17.4, 19.6]) {
    const la = sampleStadiumOval(stH, laneR - 0.14, yLine, arcSegs);
    const lb = sampleStadiumOval(stH, laneR + 0.14, yLine, arcSegs);
    addStripMesh(b, la, lb, '#f1eee6', { closed: true, flip: true });
  }

  // 3) Open Curved Municipal Stadium Bowl wrapping the full oval
  const bRetBot = sampleStadiumOval(stH, 23.6, PLAZA_Y, arcSegs);
  const bRetTop = sampleStadiumOval(stH, 23.6, PLAZA_Y + 1.8, arcSegs);
  const bSeatMid = sampleStadiumOval(stH, 28.4, PLAZA_Y + 5.8, arcSegs);
  const bSeatTop = sampleStadiumOval(stH, 33.0, PLAZA_Y + 9.8, arcSegs);
  const bWallTop = sampleStadiumOval(stH, 34.0, PLAZA_Y + 10.2, arcSegs);
  const bWallBot = sampleStadiumOval(stH, 34.4, PLAZA_Y, arcSegs);

  addStripMesh(b, bRetBot, bRetTop, '#8d8a82', { closed: true, flip: true });
  addStripMesh(b, bRetTop, bSeatMid, '#3a6694', { closed: true, flip: true });
  addStripMesh(b, bSeatMid, bSeatTop, '#c28845', { closed: true, flip: true });
  addStripMesh(b, bSeatTop, bWallTop, '#b3b0a8', { closed: true, flip: true });
  addStripMesh(b, bWallBot, bWallTop, '#ccc9c0', { closed: true, flip: false });

  // Exterior concrete bowl buttress ribs around the oval
  for (let i = 0; i < bWallBot.length; i += 2) {
    const p = bWallBot[i];
    const q = bWallTop[i];
    addLeanStrut(b, [p[0], PLAZA_Y, p[2]], [q[0], PLAZA_Y + 10.2, q[2]], 0.45, '#b0ada5', 0);
  }

  // 4) Covered Main Grandstand & Cantilevered Canopy on South (+Z) side
  const gx0 = -24.0;
  const gx1 = 24.0;
  // Upper grandstand seating extension + glazed VIP press box
  addTaperedBox(b, gx0, gx1, 30.5, 36.8, gx0, gx1, 32.0, 36.8, PLAZA_Y + 9.6, PLAZA_Y + 14.2, '#325a88', true, 0);
  // Exterior south grandstand concrete colonnade wall + warm illuminated concourse ribbon
  addBox(b, gx0 - 0.8, gx1 + 0.8, PLAZA_Y, PLAZA_Y + 5.4, 34.5, 37.2, '#d5d2ca', 0);
  addBox(b, gx0 - 0.6, gx1 + 0.6, PLAZA_Y + 5.4, PLAZA_Y + 7.6, 35.0, 37.3, '#ffe5ad', BUCKET.GLOW);
  addBox(b, gx0 - 0.8, gx1 + 0.8, PLAZA_Y + 7.6, PLAZA_Y + 14.4, 34.5, 37.2, '#cac7bf', 0);
  // Press box cabin with illuminated front glass strip facing north toward the track
  addBox(b, -11.0, 11.0, PLAZA_Y + 14.0, PLAZA_Y + 16.8, 33.4, 36.8, '#2d3947', 0);
  addQuad(b, [10.4, PLAZA_Y + 14.6, 33.32], [-10.4, PLAZA_Y + 14.6, 33.32], [-10.4, PLAZA_Y + 16.2, 33.32], [10.4, PLAZA_Y + 16.2, 33.32], '#ffe7b2', BUCKET.GLOW);

  // Sleek curving cantilevered steel roof canopy over the South Main Grandstand
  const cSegs = 8;
  const cBack = [];
  const cMid = [];
  const cFront = [];
  const cLip = [];
  for (let i = 0; i <= cSegs; i++) {
    const t = i / cSegs;
    const x = gx0 - 2.0 + t * (gx1 - gx0 + 4.0);
    const arch = Math.sin(t * Math.PI) * 1.4;
    cBack.push([x, PLAZA_Y + 17.0 + arch * 0.6, 38.2]);
    cMid.push([x, PLAZA_Y + 18.6 + arch, 30.8]);
    cFront.push([x, PLAZA_Y + 17.6 + arch * 0.7, 23.0]);
    cLip.push([x, PLAZA_Y + 16.9 + arch * 0.7, 23.0]);
  }
  addSmoothLoft(b, [cBack, cMid, cFront], ['#dde2e9', '#f2f4f7', '#d5dce4'], { flip: false });
  addStripMesh(b, cFront, cLip, '#fff2ce', { bucket: BUCKET.GLOW, flip: true });

  // 7 angled tubular steel raker frames supporting the main grandstand canopy
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const x = gx0 + t * (gx1 - gx0);
    const arch = Math.sin(t * Math.PI) * 1.4;
    addLeanStrut(b, [x, PLAZA_Y, 37.8], [x, PLAZA_Y + 17.2 + arch * 0.6, 37.8], 0.36, '#767f8a', 0);
    addLeanStrut(b, [x, PLAZA_Y + 14.4, 36.8], [x, PLAZA_Y + 18.4 + arch, 31.0], 0.28, '#8d96a2', 0);
    addLeanStrut(b, [x, PLAZA_Y + 18.4 + arch, 31.0], [x, PLAZA_Y + 17.5 + arch * 0.7, 23.8], 0.22, '#9aa3af', 0);
  }

  // 5) North Side Municipal Track Electronic Scoreboard (x = 0, z = -34.5)
  addBox(b, -9.5, 9.5, PLAZA_Y + 9.8, PLAZA_Y + 17.6, -35.6, -33.6, '#272e38', 0);
  addQuad(b, [-8.6, PLAZA_Y + 10.6, -33.52], [8.6, PLAZA_Y + 10.6, -33.52], [8.6, PLAZA_Y + 16.8, -33.52], [-8.6, PLAZA_Y + 16.8, -33.52], '#d7f0ff', BUCKET.GLOW);
  // North, East & West warm illuminated concourse entrance arches
  addQuad(b, [7.5, PLAZA_Y + 1.0, -34.5], [-7.5, PLAZA_Y + 1.0, -34.5], [-7.5, PLAZA_Y + 5.2, -34.5], [7.5, PLAZA_Y + 5.2, -34.5], '#ffe3a8', BUCKET.GLOW);

  // 6) 4 Corner Floodlight Towers (reaching exact maxY = 28.0 m)
  const corners = [
    { x: -37.5, z: -31.0 },
    { x:  37.5, z: -31.0 },
    { x: -37.5, z:  31.0 },
    { x:  37.5, z:  31.0 },
  ];
  for (const c of corners) {
    addFloodlightTower(b, {
      x: c.x, z: c.z, yBase: PLAZA_Y, yTop: 28.0,
      aimX: 0, aimZ: 0,
      headW: 6.4, headH: 4.0,
    });
  }

  // 7) Broad Civic Entrance Stairs & Surrounding Park Trees
  addEntranceStairs(b, { cx: 0, zInner: 37.2, zOuter: 43.2, halfW: 11.0, y0: PLAZA_Y, y1: PLAZA_Y + 2.2, steps: 4 });
  addEntranceStairs(b, { cx: 0, zInner: -34.6, zOuter: -39.6, halfW: 8.5, y0: PLAZA_Y, y1: PLAZA_Y + 1.8, steps: 3 });

  const treeCoords = [
    [-52, -39, 1.15, 'pine'], [-30, -40, 1.05, 'zelkova'], [30, -40, 1.05, 'zelkova'], [52, -39, 1.15, 'pine'],
    [-53, -18, 1.05, 'zelkova'], [53, -18, 1.05, 'zelkova'],
    [-53,  18, 1.05, 'zelkova'], [53,  18, 1.05, 'zelkova'],
    [-52,  39, 1.15, 'pine'], [-30,  40, 1.05, 'zelkova'], [30,  40, 1.05, 'zelkova'], [52,  39, 1.15, 'pine'],
  ];
  treeCoords.forEach(([tx, tz, sc, kind], idx) => {
    addLeanParkTree(b, tx, tz, PLAZA_Y, sc, 7310 + idx * 23, kind);
  });

  // Walkable flanking collision boxes covering the 4 bowl stands while leaving running track & infield open
  const coll = [
    [-26,  26,  24,  38, 20], // south covered main grandstand
    [-24,  24, -36, -24, 18], // north open stand & scoreboard
    [-52, -39, -22,  22, 11], // west curved bowl
    [ 39,  52, -22,  22, 11], // east curved bowl
  ];

  return { b, coll };
}

// ============================================================================
// Archetype Definitions & 13 Regional Korean Stadium Placements
// ============================================================================

const ARCHETYPES = [
  {
    key: 'baseball',
    id: 'shared-kr-stadium-baseball',
    prefix: 'kr_stadium_baseball',
    name: 'Korean Pro Baseball Stadium & Sports Park (한국 프로야구장 및 체육공원)',
    origin: [129.0615, 35.1940],
    emissiveNight: 1.55,
    notes: 'Reusable procedural Korean pro baseball stadium and sports park archetype (CC-BY-SA-4.0, own work, no brands). Curved horseshoe tiered bowl, cantilevered canopy, emerald turf and ochre infield diamond, central LED scoreboard, 4 cantilevered floodlight towers, and deep concrete slope skirt.',
    build: buildBaseballStadium,
  },
  {
    key: 'worldcup',
    id: 'shared-kr-stadium-worldcup',
    prefix: 'kr_stadium_worldcup',
    name: 'Korean World Cup Stadium & Sports Plaza (한국 월드컵경기장 및 체육광장)',
    origin: [127.3248, 36.3653],
    emissiveNight: 1.50,
    notes: 'Reusable procedural Korean World Cup football stadium and plaza archetype (CC-BY-SA-4.0, own work, no brands). Monumental oval 2-tier bowl, curving white tensile membrane canopy wings with 4 inclined cable-stayed steel masts, regulation turf pitch, illuminated concourse ring, and deep concrete slope skirt.',
    build: buildWorldCupStadium,
  },
  {
    key: 'athletic',
    id: 'shared-kr-stadium-athletic',
    prefix: 'kr_stadium_athletic',
    name: 'Korean Municipal Athletic Stadium & Civic Sports Park (한국 종합운동장 및 시민체육공원)',
    origin: [127.4727, 36.6395],
    emissiveNight: 1.45,
    notes: 'Reusable procedural Korean municipal multi-purpose athletic stadium archetype (CC-BY-SA-4.0, own work, no brands). Terracotta-red 400 m oval running track around emerald infield, covered main grandstand canopy, open curved bowl seating, 4 corner floodlight towers, and deep concrete slope skirt.',
    build: buildAthleticStadium,
  },
];

// 13 iconic regional Korean baseball, World Cup, and municipal athletic stadiums nationwide
// using clean public/municipal Korean names (no corporate sponsor brand names).
const STADIUM_PLACEMENTS = [
  { id: 'busan-sajik-baseball', variant: 'baseball', name: '부산 사직야구장', enName: 'Busan Sajik Baseball Stadium', gu: '부산 동래구', enGu: 'Dongnae-gu, Busan', lat: 35.1940, lon: 129.0615, ry: -0.42, scale: 1.04 },
  { id: 'busan-asiad-stadium', variant: 'worldcup', name: '부산 아시아드주경기장', enName: 'Busan Asiad Main Stadium', gu: '부산 연제구', enGu: 'Yeonje-gu, Busan', lat: 35.1901, lon: 129.0583, ry: 0.28, scale: 1.08 },
  { id: 'daegu-suseong-baseball', variant: 'baseball', name: '대구 야구장', enName: 'Daegu Baseball Stadium', gu: '대구 수성구', enGu: 'Suseong-gu, Daegu', lat: 35.8411, lon: 128.6815, ry: 0.65, scale: 1.02 },
  { id: 'daegu-stadium', variant: 'worldcup', name: '대구 스타디움', enName: 'Daegu Stadium', gu: '대구 수성구', enGu: 'Suseong-gu, Daegu', lat: 35.8297, lon: 128.6902, ry: -1.18, scale: 1.09 },
  { id: 'gwangju-bukgu-baseball', variant: 'baseball', name: '광주 야구장', enName: 'Gwangju Baseball Stadium', gu: '광주 북구', enGu: 'Buk-gu, Gwangju', lat: 35.1682, lon: 126.8891, ry: 0.34, scale: 0.98 },
  { id: 'daejeon-worldcup-stadium', variant: 'worldcup', name: '대전 월드컵경기장', enName: 'Daejeon World Cup Stadium', gu: '대전 유성구', enGu: 'Yuseong-gu, Daejeon', lat: 36.3653, lon: 127.3248, ry: 1.52, scale: 1.03 },
  { id: 'incheon-munhak-stadium', variant: 'worldcup', name: '인천 문학경기장', enName: 'Incheon Munhak Stadium', gu: '인천 미추홀구', enGu: 'Michuhol-gu, Incheon', lat: 37.4351, lon: 126.6907, ry: 0.08, scale: 1.06 },
  { id: 'suwon-baseball-stadium', variant: 'baseball', name: '수원 야구장', enName: 'Suwon Baseball Stadium', gu: '경기 수원시', enGu: 'Suwon, Gyeonggi', lat: 37.2997, lon: 127.0097, ry: -0.78, scale: 0.96 },
  { id: 'changwon-masan-baseball', variant: 'baseball', name: '창원 마산야구장', enName: 'Changwon Masan Baseball Stadium', gu: '경남 창원시', enGu: 'Changwon, Gyeongnam', lat: 35.2226, lon: 128.5823, ry: 0.52, scale: 0.94 },
  { id: 'ulsan-munsu-stadium', variant: 'worldcup', name: '울산 문수축구경기장', enName: 'Ulsan Munsu Football Stadium', gu: '울산 남구', enGu: 'Nam-gu, Ulsan', lat: 35.5352, lon: 129.2595, ry: -0.64, scale: 1.00 },
  { id: 'jeonju-worldcup-stadium', variant: 'worldcup', name: '전주 월드컵경기장', enName: 'Jeonju World Cup Stadium', gu: '전북 전주시', enGu: 'Jeonju, Jeonbuk', lat: 35.8681, lon: 127.0644, ry: 1.36, scale: 0.98 },
  // jeju-worldcup-stadium has its own model: scripts/gen-jeju-worldcup-stadium.mjs
  { id: 'cheongju-athletic-stadium', variant: 'athletic', name: '청주 종합운동장', enName: 'Cheongju Sports Complex Stadium', gu: '충북 청주시', enGu: 'Cheongju, Chungbuk', lat: 36.6395, lon: 127.4727, ry: -0.35, scale: 0.96 },
  { id: 'gangneung-athletic-stadium', variant: 'athletic', name: '강릉 종합운동장', enName: 'Gangneung Sports Complex Stadium', gu: '강원 강릉시', enGu: 'Gangneung, Gangwon', lat: 37.7736, lon: 128.8975, ry: 1.12, scale: 0.90 },
];

async function main() {
  // 1) Generate all 3 reusable archetype GLBs and their CC-BY-SA-4.0 contribution manifests.
  const archStats = new Map();
  const archetypesMeta = {};

  for (const arch of ARCHETYPES) {
    const { b, coll } = arch.build();
    const outPath = path.join(REPO_ROOT, 'public/models/heroes', `${arch.id}.glb`);
    const stats = await exportHeritageGlb(b, { prefix: arch.prefix, outPath });

    const contribDoc = {
      id: arch.id,
      kind: 'landmark',
      name: arch.name,
      files: [`models/heroes/${arch.id}.glb`],
      license: 'CC-BY-SA-4.0',
      attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
      author: 'yj-yu',
      ownWork: true,
      noBrands: true,
      aiAssisted: true,
      origin: arch.origin,
      notes: arch.notes,
    };
    const contribPath = path.join(REPO_ROOT, 'contributions/assets', `${arch.id}.json`);
    fs.mkdirSync(path.dirname(contribPath), { recursive: true });
    fs.writeFileSync(contribPath, JSON.stringify(contribDoc, null, 2) + '\n', 'utf8');

    archStats.set(arch.key, { arch, stats, coll });
    archetypesMeta[arch.key] = {
      id: arch.id,
      glb: `models/heroes/${arch.id}.glb`,
      manifest: `contributions/assets/${arch.id}.json`,
      bytes: stats.bytes,
      triangles: stats.triangles,
      drawCalls: stats.drawCalls,
      baseHeight: Number(stats.maxY.toFixed(2)),
      minY: Number(stats.minY.toFixed(2)),
      footprint: [Number(stats.spanX.toFixed(2)), Number(stats.spanZ.toFixed(2))],
    };

    console.log(
      `[gen-kr-stadiums] ${arch.id}: ${(stats.bytes / 1024).toFixed(1)} KB, ${stats.triangles} tris, ` +
      `${stats.drawCalls} draws, span=${stats.spanX.toFixed(1)}x${stats.spanZ.toFixed(1)}m, ` +
      `y=[${stats.minY.toFixed(2)}, ${stats.maxY.toFixed(2)}]`
    );
  }

  // 2) Load world-static.json and en.json read-only to verify clearances, uniqueness, and i18n compatibility.
  const worldStatic = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/world-static.json'), 'utf8'));
  const enJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/i18n/en.json'), 'utf8'));
  const O = getManifestOrigin(REPO_ROOT);
  const distM = (la1, lo1, la2, lo2) => Math.hypot((lo1 - lo2) * O.kx, (la2 - la1) * O.kz);

  const existingHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
  const existingIds = new Set(existingHeroes.map(h => h.id));
  const existingNames = new Set(existingHeroes.map(h => h.name));

  const seenIds = new Set();
  const seenKoNames = new Set();
  const seenEnNames = new Set();

  for (let i = 0; i < STADIUM_PLACEMENTS.length; i++) {
    const p = STADIUM_PLACEMENTS[i];
    if (!archStats.has(p.variant)) throw new Error(`Unknown variant "${p.variant}" for ${p.id}`);
    if (seenIds.has(p.id)) throw new Error(`Duplicate stadium id: ${p.id}`);
    if (seenKoNames.has(p.name)) throw new Error(`Duplicate Korean stadium name: ${p.name}`);
    if (seenEnNames.has(p.enName)) throw new Error(`Duplicate English stadium name: ${p.enName}`);
    if (existingIds.has(p.id)) throw new Error(`Stadium id already exists in world-static.json: ${p.id}`);
    if (existingNames.has(p.name)) throw new Error(`Stadium name already exists in world-static.json: ${p.name}`);
    if (Object.prototype.hasOwnProperty.call(enJson, p.name) && enJson[p.name] !== p.enName) {
      throw new Error(`i18n conflict for "${p.name}": existing="${enJson[p.name]}" vs "${p.enName}"`);
    }
    if (Object.prototype.hasOwnProperty.call(enJson, p.gu) && enJson[p.gu] !== p.enGu) {
      throw new Error(`i18n conflict for "${p.gu}": existing="${enJson[p.gu]}" vs "${p.enGu}"`);
    }
    if (p.scale < 0.88 || p.scale > 1.10) {
      throw new Error(`Scale ${p.scale} out of [0.88, 1.10] for ${p.id}`);
    }

    for (const h of existingHeroes) {
      const d = distM(p.lat, p.lon, h.lat, h.lon);
      if (d < 250) {
        throw new Error(`${p.id} is only ${d.toFixed(1)} m from existing landmark ${h.id} (min 250 m)`);
      }
    }
    for (let j = 0; j < i; j++) {
      const q = STADIUM_PLACEMENTS[j];
      const d = distM(p.lat, p.lon, q.lat, q.lon);
      if (d < 250) {
        throw new Error(`${p.id} is only ${d.toFixed(1)} m from ${q.id} (min 250 m)`);
      }
    }

    seenIds.add(p.id);
    seenKoNames.add(p.name);
    seenEnNames.add(p.enName);
  }

  // 3) Sample real Terrarium DEM elevation for all 13 placements in one batch.
  const xzPts = STADIUM_PLACEMENTS.map(p => latLonToXZ(p.lat, p.lon, REPO_ROOT));
  const demValues = sampleDemPoints(xzPts, CACHE_DIR);

  const landmarks = [];
  const allI18n = {};

  for (let i = 0; i < STADIUM_PLACEMENTS.length; i++) {
    const p = STADIUM_PLACEMENTS[i];
    const demY = demValues[i];
    if (!Number.isFinite(demY)) {
      throw new Error(`Non-finite DEM sample for ${p.id}: ${demY}`);
    }

    const { arch, stats, coll: baseColl } = archStats.get(p.variant);
    const scaledColl = baseColl.map(([x0, x1, z0, z1, ch]) => [
      Number((x0 * p.scale).toFixed(2)),
      Number((x1 * p.scale).toFixed(2)),
      Number((z0 * p.scale).toFixed(2)),
      Number((z1 * p.scale).toFixed(2)),
      Number((ch * p.scale).toFixed(2)),
    ]);

    const halfDiag = (Math.hypot(stats.spanX, stats.spanZ) * 0.5) * p.scale;
    const h = Number((stats.maxY * p.scale).toFixed(2));
    const r = Math.ceil(halfDiag + 2);

    allI18n[p.name] = p.enName;
    allI18n[p.gu] = p.enGu;

    landmarks.push({
      variant: p.variant,
      hero: {
        id: p.id,
        name: p.name,
        gu: p.gu,
        lat: p.lat,
        lon: p.lon,
        h,
        exclusionRadius: 48,
        kr: 1,
        est: 1,
      },
      demY: Number(demY.toFixed(2)),
      meta: {
        id: p.id,
        r,
        far: false,
        near: 1600,
        pre: 420,
        ev: 900,
        approxFacade: true,
        approxDims: true,
        emissiveNight: arch.emissiveNight,
        glb: `models/heroes/${arch.id}.glb`,
        ry: p.ry,
        scale: p.scale,
        coll: scaledColl,
        yOff: -1.0,
      },
      treeClear: [p.lat, p.lon, Math.max(48, r), `경기장 ${p.name}`],
      i18n: {
        [p.name]: p.enName,
        [p.gu]: p.enGu,
      },
    });
  }

  const catalogDoc = {
    catalog: 'reusable-kr-stadiums',
    batch: 'reusable-kr-stadiums',
    testFile: 'tests/reusable-kr-stadiums.mjs',
    archetypes: archetypesMeta,
    i18n: allI18n,
    landmarks,
  };

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/stadiums.json');
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');
  console.log(`[gen-kr-stadiums] Wrote ${landmarks.length} stadium placements to ${path.relative(REPO_ROOT, catalogPath)}`);
}

await main();
