// Procedural generator for 3 reusable Korean coastal beach plaza, boardwalk,
// and surfing lounge archetype GLBs plus a declarative placement catalog
// across 24 famous Korean beaches nationwide.
//
// Builds:
//   1. public/models/heroes/shared-kr-beach-pavilion.glb   (height ~10.5 m, ~34x22 m, ~50-80 KB, 2 draw calls)
//   2. public/models/heroes/shared-kr-beach-boardwalk.glb  (height ~7.5 m,  ~32x20 m, ~50-80 KB, 2 draw calls)
//   3. public/models/heroes/shared-kr-beach-surf.glb       (height ~7.8 m,  ~30x20 m, ~50-80 KB, 2 draw calls)
//   4. contributions/assets/shared-kr-beach-{pavilion,boardwalk,surf}.json (CC-BY-SA-4.0)
//   5. scripts/regional-landmarks/reusable/beaches.json    (24 real Korean beach placements)
//
// Run: TERRARIUM_CACHE=/tmp/terrarium_beaches node scripts/gen-reusable-kr-beaches.mjs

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
  addBlob,
  addTerrainPlinthSkirt,
  addKoreanPine,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE_DIR = process.env.TERRARIUM_CACHE || '/tmp/terrarium_beaches';
const MIN_CLEARANCE_M = 250;

const round2 = v => Math.round(v * 100) / 100;
const round3 = v => Math.round(v * 1000) / 1000;

function makeXform(cx, cz, ry = 0) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return (lx, y, lz) => [cx + lx * c + lz * s, y, cz - lx * s + lz * c];
}

function addRotBox(b, cx, cz, ry, lx0, lx1, ly0, ly1, lz0, lz1, hex, bucket = 0, top = true) {
  const xf = makeXform(cx, cz, ry);
  const p00 = xf(lx0, ly0, lz1), p10 = xf(lx1, ly0, lz1), p11 = xf(lx1, ly1, lz1), p01 = xf(lx0, ly1, lz1);
  const q00 = xf(lx1, ly0, lz0), q10 = xf(lx0, ly0, lz0), q11 = xf(lx0, ly1, lz0), q01 = xf(lx1, ly1, lz0);
  b.pushQuad(bucket, p00, p10, p11, p01, hex);
  b.pushQuad(bucket, q00, q10, q11, q01, hex);
  b.pushQuad(bucket, p10, q00, q01, p11, hex);
  b.pushQuad(bucket, q10, p00, p01, q11, hex);
  if (top) b.pushQuad(bucket, p01, p11, q01, q11, hex);
}

// Lean shared-vertex 3-sided prism strut (6 tris / 6 verts) for poles, railings, braces, and masts.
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
      const ca = Math.cos(a);
      const sa = Math.sin(a);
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

// Shared-vertex smooth multi-ring revolution lathe for compact curved forms.
function addSmoothLathe(b, { cx = 0, cz = 0, rings, sides = 10, angleOff = 0, bucket = 0, capTop = false } = {}) {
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

// Striped conical beach parasol with slender pole and scalloped valance skirt (lean indexed mesh).
function addBeachParasol(b, {
  x = 0, z = 0, y = 0, radius = 1.55, height = 2.45,
  stripeHex = '#2376b2', creamHex = '#f5f2ea', poleHex = '#d4d8dc',
} = {}) {
  const sides = 8;
  const yEave = y + height - 0.44;
  const yApex = y + height;
  addTriStrut(b, [x, y - 0.12, z], [x, yApex - 0.04, z], 0.036, poleHex, 0);
  const apex = [x, yApex, z];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = (j / sides) * Math.PI * 2;
    const p0 = [x + Math.cos(a0) * radius, yEave, z + Math.sin(a0) * radius];
    const p1 = [x + Math.cos(a1) * radius, yEave, z + Math.sin(a1) * radius];
    const hex = i % 2 === 0 ? stripeHex : creamHex;
    b.pushTri(0, apex, p1, p0, hex);
  }
}

// Wooden beach sun lounger with inclined headrest and beach towel (lean 6-quad silhouette).
function addSunLounger(b, { x = 0, z = 0, y = 0, ry = 0, towelHex = '#2e82b5' } = {}) {
  const xf = makeXform(x, z, ry);
  // Slatted timber bed box + front/back frame rails.
  addRotBox(b, x, z, ry, -0.35, 0.35, y + 0.16, y + 0.28, -0.36, 0.76, '#b3824d');
  // Inclined wooden backrest panel.
  b.pushQuad(
    0,
    xf(-0.34, y + 0.27, -0.34),
    xf(0.34, y + 0.27, -0.34),
    xf(0.34, y + 0.62, -0.82),
    xf(-0.34, y + 0.62, -0.82),
    '#9e6d3d'
  );
  // Bright beach towel draped over bed and backrest.
  b.pushQuad(
    0,
    xf(-0.29, y + 0.295, 0.56),
    xf(0.29, y + 0.295, 0.56),
    xf(0.29, y + 0.295, -0.30),
    xf(-0.29, y + 0.295, -0.30),
    towelHex
  );
  b.pushQuad(
    0,
    xf(-0.28, y + 0.31, -0.30),
    xf(0.28, y + 0.31, -0.30),
    xf(0.28, y + 0.58, -0.74),
    xf(-0.28, y + 0.58, -0.74),
    towelHex
  );
}

// Compact coastal timber viewing bench with dark bronze legs.
function addBeachBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.0 } = {}) {
  const hl = length * 0.5;
  for (const sx of [-1, 1]) {
    const lx = sx * (hl * 0.74);
    addRotBox(b, x, z, ry, lx - 0.05, lx + 0.05, y, y + 0.44, -0.22, 0.22, '#363b42', 0, false);
  }
  addRotBox(b, x, z, ry, -hl, hl, y + 0.44, y + 0.50, -0.24, 0.24, '#b37e47');
  addRotBox(b, x, z, ry, -hl, hl, y + 0.62, y + 0.82, -0.30, -0.23, '#966639');
}

// Coastal promenade lantern post or low deck bollard lamp with warm glow head.
function addCoastalLamp(b, { x = 0, z = 0, y = 0, height = 3.2, style = 'post' } = {}) {
  if (style === 'bollard') {
    addSmoothLathe(b, {
      cx: x, cz: z, sides: 5, capTop: false,
      rings: [
        { y, r: 0.14, hex: '#3b414a' },
        { y: y + 0.62, r: 0.12, hex: '#434a54' },
      ],
    });
    addSmoothLathe(b, {
      cx: x, cz: z, sides: 5, bucket: BUCKET.GLOW, capTop: false,
      rings: [
        { y: y + 0.62, r: 0.11, hex: '#ffe39a' },
        { y: y + 0.84, r: 0.11, hex: '#ffd57a' },
      ],
    });
    addSmoothLathe(b, {
      cx: x, cz: z, sides: 5, capTop: true,
      rings: [
        { y: y + 0.84, r: 0.15, hex: '#343942' },
        { y: y + 0.94, r: 0.06, hex: '#343942' },
      ],
    });
    return;
  }
  addSmoothLathe(b, {
    cx: x, cz: z, sides: 5, capTop: false,
    rings: [
      { y, r: 0.16, hex: '#39414c' },
      { y: y + height - 0.50, r: 0.065, hex: '#46505e' },
    ],
  });
  addSmoothLathe(b, {
    cx: x, cz: z, sides: 5, bucket: BUCKET.GLOW, capTop: false,
    rings: [
      { y: y + height - 0.50, r: 0.16, hex: '#ffe294' },
      { y: y + height - 0.16, r: 0.19, hex: '#ffd372' },
    ],
  });
  addSmoothLathe(b, {
    cx: x, cz: z, sides: 5, capTop: true,
    rings: [
      { y: y + height - 0.16, r: 0.28, hex: '#2e353f' },
      { y: y + height, r: 0.04, hex: '#2e353f' },
    ],
  });
}

// Red-and-white maritime rescue lifebuoy ring mounted in vertical plane (compact 6-segment ring).
function addLifebuoy(b, { x = 0, z = 0, y = 0, ry = 0, radius = 0.42 } = {}) {
  const xf = makeXform(x, z, ry);
  const segs = 6;
  const rIn = radius * 0.56;
  const rOut = radius;
  const halfT = 0.06;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = (j / segs) * Math.PI * 2;
    const hex = i % 2 === 0 ? '#dc3e2a' : '#f4f2ec';
    const x0o = Math.cos(a0) * rOut, y0o = y + Math.sin(a0) * rOut;
    const x1o = Math.cos(a1) * rOut, y1o = y + Math.sin(a1) * rOut;
    const x0i = Math.cos(a0) * rIn, y0i = y + Math.sin(a0) * rIn;
    const x1i = Math.cos(a1) * rIn, y1i = y + Math.sin(a1) * rIn;
    b.pushQuad(0, xf(x0i, y0i, halfT), xf(x0o, y0o, halfT), xf(x1o, y1o, halfT), xf(x1i, y1i, halfT), hex);
    b.pushQuad(0, xf(x0o, y0o, -halfT), xf(x0o, y0o, halfT), xf(x1o, y1o, halfT), xf(x1o, y1o, -halfT), hex);
  }
}

// Sweeping curved coastal wave-roof canopy using shared-vertex indexed strip meshes.
function addWaveRoof(b, {
  cx = 0, cz = 0, yBase = 4.2, width = 12.0, depth = 6.2,
  amp = 0.72, thick = 0.24, segsX = 10,
  topHex = '#f1f3f5', underHex = '#2a80b8', trimHex = '#d5dde4',
} = {}) {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const profileY = u => yBase + Math.sin(u * Math.PI) * amp * 0.85 + Math.sin(u * Math.PI * 2) * amp * 0.38;

  const emitStrip = (fnA, fnB, hex, normalHint) => {
    const pos = [], norm = [], col = [], idx = [];
    const rgb = hexToLinear(hex);
    for (let i = 0; i <= segsX; i++) {
      const u = i / segsX;
      const pA = fnA(u), pB = fnB(u);
      pos.push(pA[0], pA[1], pA[2], pB[0], pB[1], pB[2]);
      norm.push(normalHint[0], normalHint[1], normalHint[2], normalHint[0], normalHint[1], normalHint[2]);
      col.push(rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2]);
      if (i < segsX) {
        const k = i * 2;
        idx.push(k, k + 2, k + 3, k, k + 3, k + 1);
      }
    }
    b.pushIndexedMesh(0, pos, norm, col, idx);
  };

  const xf = u => cx - hw + u * width;
  const yf = u => profileY(u) + 0.34;
  const yb = u => profileY(u) - 0.14;

  // Top canopy deck, ocean-blue underside soffit, and front/back fascia trims.
  emitStrip(u => [xf(u), yf(u) + thick, cz + hd], u => [xf(u), yb(u) + thick, cz - hd], topHex, [0, 1, 0]);
  emitStrip(u => [xf(u), yb(u), cz - hd], u => [xf(u), yf(u), cz + hd], underHex, [0, -1, 0]);
  emitStrip(u => [xf(u), yf(u), cz + hd], u => [xf(u), yf(u) + thick, cz + hd], trimHex, [0, 0, 1]);
  emitStrip(u => [xf(u), yb(u) + thick, cz - hd], u => [xf(u), yb(u), cz - hd], trimHex, [0, 0, -1]);

  // End fascia caps.
  for (const sx of [-1, 1]) {
    const u = sx < 0 ? 0 : 1;
    const ex = xf(u);
    const yFront = yf(u), yBack = yb(u);
    if (sx > 0) {
      b.pushQuad(0, [ex, yFront, cz + hd], [ex, yBack, cz - hd], [ex, yBack + thick, cz - hd], [ex, yFront + thick, cz + hd], trimHex);
    } else {
      b.pushQuad(0, [ex, yBack, cz - hd], [ex, yFront, cz + hd], [ex, yFront + thick, cz + hd], [ex, yBack + thick, cz - hd], trimHex);
    }
  }
}

// Sculptural curved white coastal beach entrance and photo arch frame with inner glow ribbon (shared-vertex).
function addSculpturalPhotoArch(b, {
  cx = 0, cz = 0, yBase = 2.4, span = 8.4, archH = 5.1, depth = 1.15, segs = 12,
  outerHex = '#f5f4f0', innerHex = '#2b82ba', glowHex = '#ffe29a',
} = {}) {
  const rxOut = span * 0.5;
  const ryOut = archH;
  const thickR = 0.68;
  const rxIn = rxOut - thickR;
  const ryIn = ryOut - thickR;
  const hd = depth * 0.5;

  const pt = (a, rx, ry, zOff) => [cx + Math.cos(a) * rx, yBase + Math.sin(a) * ry, cz + zOff];
  const emitRibbon = (bucket, fn0, fn1, hex, normFn) => {
    const pos = [], norm = [], col = [], idx = [];
    const rgb = hexToLinear(hex);
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI;
      const p0 = fn0(a), p1 = fn1(a);
      const n = normFn(a);
      pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
      norm.push(n[0], n[1], n[2], n[0], n[1], n[2]);
      col.push(rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2]);
      if (i < segs) {
        const k = i * 2;
        idx.push(k, k + 1, k + 3, k, k + 3, k + 2);
      }
    }
    b.pushIndexedMesh(bucket, pos, norm, col, idx);
  };

  emitRibbon(0, a => pt(a, rxIn, ryIn, hd), a => pt(a, rxOut, ryOut, hd), outerHex, () => [0, 0, 1]);
  emitRibbon(0, a => pt(a, rxOut, ryOut, -hd), a => pt(a, rxIn, ryIn, -hd), '#e6e4de', () => [0, 0, -1]);
  emitRibbon(0, a => pt(a, rxOut, ryOut, -hd), a => pt(a, rxOut, ryOut, hd), '#eceae4', a => [Math.cos(a), Math.sin(a), 0]);
  emitRibbon(0, a => pt(a, rxIn, ryIn, hd), a => pt(a, rxIn, ryIn, -hd), innerHex, a => [-Math.cos(a), -Math.sin(a), 0]);
  emitRibbon(BUCKET.GLOW, a => pt(a, rxIn - 0.02, ryIn - 0.02, 0.14), a => pt(a, rxIn - 0.02, ryIn - 0.02, -0.14), glowHex, a => [-Math.cos(a), -Math.sin(a), 0]);

  for (const sx of [-1, 1]) {
    const fx = cx + sx * (rxOut - thickR * 0.5);
    addBox(b, fx - 0.56, fx + 0.56, yBase - 0.06, yBase + 0.42, cz - hd - 0.16, cz + hd + 0.16, '#c6c0b4', 0);
  }
}

// Sculpted upright surfboard for coastal surf racks (lean shared-vertex hull + center stripe).
function addSurfboard(b, {
  x = 0, z = 0, y = 0, ry = 0, height = 2.15, halfW = 0.27,
  hex = '#f2b830', stripeHex = '#f7f5ef',
} = {}) {
  const xf = makeXform(x, z, ry);
  const t = 0.036;
  const lv = [
    { f: 0.00, w: 0.45 },
    { f: 0.48, w: 1.00 },
    { f: 0.85, w: 0.62 },
    { f: 1.00, w: 0.03 },
  ];
  const emitFace = (zSign, widthScale, faceHex) => {
    const pos = [], norm = [], col = [], idx = [];
    const rgb = hexToLinear(faceHex);
    const nVec = [Math.sin(ry) * zSign, 0, Math.cos(ry) * zSign];
    for (let i = 0; i < lv.length; i++) {
      const ly = y + lv[i].f * height;
      const w = lv[i].w * halfW * widthScale;
      const lz = -lv[i].f * 0.20 + zSign * t;
      const pL = xf(-w, ly, lz);
      const pR = xf(w, ly, lz);
      pos.push(pL[0], pL[1], pL[2], pR[0], pR[1], pR[2]);
      norm.push(nVec[0], nVec[1], nVec[2], nVec[0], nVec[1], nVec[2]);
      col.push(rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2]);
      if (i < lv.length - 1) {
        const k = i * 2;
        if (zSign > 0) idx.push(k, k + 1, k + 3, k, k + 3, k + 2);
        else idx.push(k + 1, k, k + 2, k + 1, k + 2, k + 3);
      }
    }
    b.pushIndexedMesh(0, pos, norm, col, idx);
  };
  emitFace(1, 1.0, hex);
  emitFace(-1, 1.0, hex);
  emitFace(1.22, 0.22, stripeHex);
}

// Evening string-lamp catenary span with compact warm glowing festoon bulbs.
function addStringLights(b, p0, p1, sag = 0.45, bulbs = 4) {
  const segs = bulbs + 1;
  const ptAt = t => [
    p0[0] + (p1[0] - p0[0]) * t,
    p0[1] + (p1[1] - p0[1]) * t - 4 * sag * t * (1 - t),
    p0[2] + (p1[2] - p0[2]) * t,
  ];
  // Lean ribbon wire + glowing 4-sided diamond festoon bulbs.
  const pos = [], norm = [], col = [], idx = [];
  const wireCol = hexToLinear('#2d333b');
  for (let i = 0; i <= segs; i++) {
    const pt = ptAt(i / segs);
    pos.push(pt[0], pt[1], pt[2], pt[0], pt[1] + 0.032, pt[2]);
    norm.push(0, 0, 1, 0, 0, 1);
    col.push(wireCol[0], wireCol[1], wireCol[2], wireCol[0], wireCol[1], wireCol[2]);
    if (i < segs) {
      const k = i * 2;
      idx.push(k, k + 2, k + 3, k, k + 3, k + 1);
    }
  }
  b.pushIndexedMesh(0, pos, norm, col, idx);

  for (let i = 1; i <= bulbs; i++) {
    const pt = ptAt(i / (bulbs + 1));
    const r = 0.095;
    const yb = pt[1] - 0.14;
    // Compact 4-sided octahedron glowing bulb (8 tris, 6 verts).
    const bPos = [
      pt[0], yb - r * 1.1, pt[2],
      pt[0] + r, yb, pt[2],
      pt[0], yb, pt[2] + r,
      pt[0] - r, yb, pt[2],
      pt[0], yb, pt[2] - r,
      pt[0], yb + r * 1.1, pt[2],
    ];
    const bNorm = [
      0, -1, 0,
      1, 0, 0,
      0, 0, 1,
      -1, 0, 0,
      0, 0, -1,
      0, 1, 0,
    ];
    const cWarm = hexToLinear('#ffe499');
    const bCol = [];
    for (let v = 0; v < 6; v++) bCol.push(cWarm[0], cWarm[1], cWarm[2]);
    const bIdx = [
      0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4,
      5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 1,
    ];
    b.pushIndexedMesh(BUCKET.GLOW, bPos, bNorm, bCol, bIdx);
  }
}

// ============================================================================
// Archetype 1: shared-kr-beach-pavilion.glb
// Korean Beach Central Plaza, Lifeguard Watchtower & Wave-Roof Shower Pavilion
// Target: ~50-80 KB, height ~10.5 m, footprint ~34 m x 22 m, 2 draw calls
// ============================================================================
async function buildBeachPavilion() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.06 },
    emissive: [0.98, 0.78, 0.36],
    seed: 801,
  });

  // Ground sand plaza at Y0 = 1.5 m; deep coastal sand-and-stone skirt drops to -5.5 m.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -16.2, x1: 16.2, z0: -10.2, z1: 10.2,
    topY: Y0, skirtDepth: 7.0,
    topHex: '#dfd0b2', sideHex: '#867f75', copingHex: '#c2bab0',
    batter: 0.75, courses: 2, topSurface: true,
  });

  // Elevated warm honey-cedar timber beach promenade deck spanning landward half.
  const deckY = Y0 + 0.36;
  addBox(b, -15.1, 15.1, Y0, deckY, -8.9, 2.2, '#a77544', 0);
  // Wide seaward timber access stairs descending from promenade onto the sandy beach.
  addBox(b, -4.8, 4.8, Y0, deckY - 0.14, 2.2, 2.95, '#b2804d', 0);
  addBox(b, -4.8, 4.8, Y0, deckY - 0.26, 2.95, 3.60, '#9c6b3d', 0);
  // Low coastal timber-and-steel safety curb railings flanking the central beach stairs.
  for (const [x0, x1] of [[-14.8, -5.2], [5.2, 14.8]]) {
    addTriStrut(b, [x0, deckY + 0.92, 2.04], [x1, deckY + 0.92, 2.04], 0.052, '#8d5f36', 0);
    addTriStrut(b, [x0, deckY + 0.48, 2.04], [x1, deckY + 0.48, 2.04], 0.028, '#3c4652', 0);
    for (let px = x0 + 0.15; px <= x1 - 0.05; px += 3.1) {
      addTriStrut(b, [px, deckY, 2.04], [px, deckY + 0.95, 2.04], 0.045, '#3b4450', 0);
    }
  }

  // Iconic 2-story white-and-blue coastal lifeguard watchtower (해변 안전망루) at (-6.4, -3.0).
  const wx = -6.4;
  const wz = -3.0;
  const yDeck2 = deckY + 4.05; // 5.91 m
  // Concrete pier base pad.
  addBox(b, wx - 2.6, wx + 2.6, deckY, deckY + 0.34, wz - 2.3, wz + 2.3, '#bab4aa', 0);
  // 4 splayed white steel stilt legs + cross X-bracing.
  const legCorners = [
    [-2.05, -1.75], [2.05, -1.75], [2.05, 1.75], [-2.05, 1.75],
  ];
  for (const [dx, dz] of legCorners) {
    addTriStrut(b, [wx + dx, deckY + 0.30, wz + dz], [wx + dx * 0.84, yDeck2, wz + dz * 0.84], 0.14, '#f0f1f3', 0);
  }
  // X-braces on left, right, and rear bays (front open for beach lifeguard equipment alcove).
  addTriStrut(b, [wx - 2.0, deckY + 0.5, wz - 1.7], [wx + 1.75, yDeck2 - 0.3, wz - 1.48], 0.055, '#2574ad', 0);
  addTriStrut(b, [wx + 2.0, deckY + 0.5, wz - 1.7], [wx - 1.75, yDeck2 - 0.3, wz - 1.48], 0.055, '#2574ad', 0);
  addTriStrut(b, [wx - 2.0, deckY + 0.5, wz + 1.7], [wx - 1.75, yDeck2 - 0.3, wz - 1.48], 0.055, '#2574ad', 0);
  addTriStrut(b, [wx + 2.0, deckY + 0.5, wz - 1.7], [wx + 1.75, yDeck2 - 0.3, wz + 1.48], 0.055, '#2574ad', 0);
  // Ground-level rescue equipment locker under the stilts.
  addBox(b, wx - 1.25, wx + 1.25, deckY + 0.34, deckY + 2.30, wz - 1.15, wz + 0.65, '#eceae4', 0);
  addBox(b, wx - 1.28, wx + 1.28, deckY + 2.05, deckY + 2.32, wz - 1.18, wz + 0.68, '#1e6ea7', 0);
  b.pushQuad(0, [wx - 0.55, deckY + 0.38, wz + 0.67], [wx + 0.55, deckY + 0.38, wz + 0.67], [wx + 0.55, deckY + 1.98, wz + 0.67], [wx - 0.55, deckY + 1.98, wz + 0.67], '#d64531');

  // External diagonal access staircase climbing the -X side up to watchtower balcony.
  addTriStrut(b, [wx - 3.65, deckY, wz + 1.45], [wx - 2.35, yDeck2, wz - 0.85], 0.07, '#3c4550', 0);
  addTriStrut(b, [wx - 2.75, deckY, wz + 1.45], [wx - 1.65, yDeck2, wz - 0.85], 0.07, '#3c4550', 0);
  b.pushQuad(
    0,
    [wx - 3.62, deckY + 0.04, wz + 1.45],
    [wx - 2.78, deckY + 0.04, wz + 1.45],
    [wx - 1.68, yDeck2 - 0.04, wz - 0.85],
    [wx - 2.38, yDeck2 - 0.04, wz - 0.85],
    '#b8bec5'
  );
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    const sx0 = wx - 3.62 + t * 1.26;
    const sy = deckY + t * (yDeck2 - deckY);
    const sz = wz + 1.45 - t * 2.30;
    addTriStrut(b, [sx0, sy, sz], [sx0 + 0.80, sy, sz], 0.045, '#d1d6dc', 0);
  }

  // Cantilevered 2nd-story watchtower observation platform & ocean-blue perimeter balcony railings.
  addBox(b, wx - 2.75, wx + 2.75, yDeck2 - 0.24, yDeck2, wz - 2.35, wz + 2.55, '#d6dce2', 0);
  // Balcony rails (+Z, -Z, -X, +X) using crisp shared-vertex rails.
  addTriStrut(b, [wx - 2.70, yDeck2 + 0.98, wz + 2.47], [wx + 2.70, yDeck2 + 0.98, wz + 2.47], 0.055, '#1e6ea7', 0);
  addTriStrut(b, [wx - 2.70, yDeck2 + 0.50, wz + 2.47], [wx + 2.70, yDeck2 + 0.50, wz + 2.47], 0.032, '#eef1f4', 0);
  addTriStrut(b, [wx - 2.70, yDeck2 + 0.98, wz - 2.27], [wx + 2.70, yDeck2 + 0.98, wz - 2.27], 0.055, '#1e6ea7', 0);
  addTriStrut(b, [wx - 2.68, yDeck2 + 0.98, wz - 2.27], [wx - 2.68, yDeck2 + 0.98, wz + 2.47], 0.055, '#1e6ea7', 0);
  addTriStrut(b, [wx + 2.68, yDeck2 + 0.98, wz - 2.27], [wx + 2.68, yDeck2 + 0.98, wz + 2.47], 0.055, '#1e6ea7', 0);
  for (const [rx, rz] of [
    [-2.66, 2.46], [0, 2.46], [2.66, 2.46],
    [-2.66, -2.26], [2.66, -2.26], [-2.66, 0.2], [2.66, 0.2],
  ]) {
    addTriStrut(b, [wx + rx, yDeck2, wz + rz], [wx + rx, yDeck2 + 1.0, wz + rz], 0.04, '#eef1f4', 0);
  }
  // Mounted maritime lifebuoy ring on seaward watchtower rail!
  addLifebuoy(b, { x: wx + 1.25, z: wz + 2.56, y: yDeck2 + 0.56, ry: 0, radius: 0.40 });

  // 2nd-story lifeguard watch cabin (white lower bulkhead + ocean-blue stripe + wrap-around glowing windows).
  const yCabTop = yDeck2 + 2.58; // 8.49 m
  addBox(b, wx - 1.85, wx + 1.85, yDeck2, yDeck2 + 0.96, wz - 1.55, wz + 1.55, '#f3f2ee', 0);
  addBox(b, wx - 1.88, wx + 1.88, yDeck2 + 0.72, yDeck2 + 0.96, wz - 1.58, wz + 1.58, '#1e6ea7', 0, { top: false });
  addBox(b, wx - 1.85, wx + 1.85, yDeck2 + 2.26, yCabTop, wz - 1.55, wz + 1.55, '#f3f2ee', 0);
  // Corner window mullions + glowing observation glass ribbon on all 4 sides.
  for (const sx of [-1.76, 1.76]) {
    for (const sz of [-1.46, 1.46]) {
      addTriStrut(b, [wx + sx, yDeck2 + 0.96, wz + sz], [wx + sx, yDeck2 + 2.26, wz + sz], 0.09, '#2f3944', 0);
    }
  }
  // Glowing cabin windows (+Z, -Z, +X, -X).
  b.pushQuad(BUCKET.GLOW, [wx - 1.66, yDeck2 + 1.02, wz + 1.52], [wx + 1.66, yDeck2 + 1.02, wz + 1.52], [wx + 1.66, yDeck2 + 2.22, wz + 1.52], [wx - 1.66, yDeck2 + 2.22, wz + 1.52], '#ffe49e');
  b.pushQuad(BUCKET.GLOW, [wx + 1.66, yDeck2 + 1.02, wz - 1.52], [wx - 1.66, yDeck2 + 1.02, wz - 1.52], [wx - 1.66, yDeck2 + 2.22, wz - 1.52], [wx + 1.66, yDeck2 + 2.22, wz - 1.52], '#ffe49e');
  b.pushQuad(BUCKET.GLOW, [wx + 1.82, yDeck2 + 1.02, wz + 1.36], [wx + 1.82, yDeck2 + 1.02, wz - 1.36], [wx + 1.82, yDeck2 + 2.22, wz - 1.36], [wx + 1.82, yDeck2 + 2.22, wz + 1.36], '#ffe49e');
  b.pushQuad(BUCKET.GLOW, [wx - 1.82, yDeck2 + 1.02, wz - 1.36], [wx - 1.82, yDeck2 + 1.02, wz + 1.36], [wx - 1.82, yDeck2 + 2.22, wz + 1.36], [wx - 1.82, yDeck2 + 2.22, wz - 1.36], '#ffe49e');

  // Sweeping nautical hipped/cantilevered blue-and-white sun-visor roof + mast reaching maxY = 10.50 m.
  addTaperedBox(b, wx - 2.65, wx + 2.65, wz - 2.25, wz + 2.45, wx - 1.25, wx + 1.25, wz - 0.95, wz + 1.05, yCabTop, yCabTop + 0.92, '#1e6ea7', true, 0);
  addBox(b, wx - 2.72, wx + 2.72, yCabTop - 0.10, yCabTop + 0.08, wz - 2.32, wz + 2.52, '#f2f4f6', 0, { top: false });
  // Roof mast & warm warning beacon dome (top = 10.50 m).
  addSmoothLathe(b, {
    cx: wx, cz: wz, sides: 6, capTop: true,
    rings: [
      { y: yCabTop + 0.92, r: 0.24, hex: '#38414b' },
      { y: yCabTop + 1.15, r: 0.10, hex: '#434d58' },
      { y: 10.16, r: 0.045, hex: '#cfd5dc' },
      { y: 10.50, r: 0.015, hex: '#cfd5dc' },
    ],
  });
  addSmoothLathe(b, {
    cx: wx, cz: wz, sides: 6, bucket: BUCKET.GLOW, capTop: true,
    rings: [
      { y: 9.86, r: 0.14, hex: '#ffca66' },
      { y: 10.12, r: 0.16, hex: '#ffdf88' },
      { y: 10.22, r: 0.04, hex: '#ffdf88' },
    ],
  });
  // Coastal safety flag flying from mast.
  b.pushQuad(0, [wx + 0.05, 9.55, wz], [wx + 0.98, 9.68, wz + 0.18], [wx + 0.92, 10.02, wz + 0.16], [wx + 0.05, 10.06, wz], '#e04832');

  // Curved wave-roof beach shower & changing pavilion (샤워장/탈의실) at (5.8, -3.5).
  const sx = 5.8;
  const sz = -3.5;
  addBox(b, sx - 6.0, sx + 6.0, deckY, deckY + 0.24, sz - 2.9, sz + 2.9, '#c7c1b6', 0);
  // Left & right changing-room wings with central shaded breezeway & foot-wash station.
  for (const side of [-1, 1]) {
    const bx = sx + side * 3.45;
    addBox(b, bx - 2.15, bx + 2.15, deckY + 0.24, deckY + 3.05, sz - 2.15, sz + 1.95, '#f2efe8', 0);
    // Warm cedar timber vertical slat accent panel + marine-blue/teal frieze stripe.
    addBox(b, bx - 2.18, bx + 2.18, deckY + 2.68, deckY + 3.05, sz - 2.18, sz + 1.98, side < 0 ? '#1f74ae' : '#2a8c8b', 0, { top: false });
    b.pushQuad(0, [bx - 1.75, deckY + 0.30, sz + 1.97], [bx - 0.85, deckY + 0.30, sz + 1.97], [bx - 0.85, deckY + 2.62, sz + 1.97], [bx - 1.75, deckY + 2.62, sz + 1.97], '#a87442');
    b.pushQuad(0, [bx + 0.15, deckY + 0.24, sz + 1.97], [bx + 1.25, deckY + 0.24, sz + 1.97], [bx + 1.25, deckY + 2.28, sz + 1.97], [bx + 0.15, deckY + 2.28, sz + 1.97], '#344759');
    b.pushQuad(BUCKET.GLOW, [bx + 0.20, deckY + 2.34, sz + 1.98], [bx + 1.20, deckY + 2.34, sz + 1.98], [bx + 1.20, deckY + 2.62, sz + 1.98], [bx + 0.20, deckY + 2.62, sz + 1.98], '#ffe399');
  }
  // Central breezeway backlit beach-info sign panel + outdoor foot-wash shower pipes.
  addBox(b, sx - 1.05, sx + 1.05, deckY + 1.25, deckY + 2.55, sz - 1.25, sz - 1.05, '#2b3948', 0);
  b.pushQuad(BUCKET.GLOW, [sx - 0.92, deckY + 1.38, sz - 1.03], [sx + 0.92, deckY + 1.38, sz - 1.03], [sx + 0.92, deckY + 2.42, sz - 1.03], [sx - 0.92, deckY + 2.42, sz - 1.03], '#ffe6a8');
  // 2 outdoor stainless-steel beach rinse shower posts in front of pavilion.
  for (const ox of [sx - 0.68, sx + 0.68]) {
    addTriStrut(b, [ox, deckY + 0.24, sz + 2.35], [ox, deckY + 2.40, sz + 2.35], 0.045, '#cfd6dc', 0);
    addTriStrut(b, [ox, deckY + 2.38, sz + 2.35], [ox, deckY + 2.32, sz + 2.68], 0.032, '#cfd6dc', 0);
  }
  // Slender white angled steel columns supporting the sweeping wave-roof canopy.
  for (const cxp of [sx - 5.6, sx - 1.4, sx + 1.4, sx + 5.6]) {
    addTriStrut(b, [cxp, deckY + 0.24, sz + 2.55], [cxp, deckY + 3.65, sz + 2.65], 0.085, '#e8edf2', 0);
    addTriStrut(b, [cxp, deckY + 0.24, sz - 2.55], [cxp, deckY + 3.35, sz - 2.65], 0.085, '#e8edf2', 0);
  }
  addWaveRoof(b, {
    cx: sx, cz: sz, yBase: deckY + 3.45,
    width: 12.6, depth: 6.4, amp: 0.72, thick: 0.24, segsX: 10,
    topHex: '#f4f6f8', underHex: '#257bb5', trimHex: '#d7e0e8',
  });

  // Colorful striped beach parasols and wooden sun loungers on the sandy seaward terrace (+Z).
  const parasols = [
    { x: -11.4, z: 6.2, stripeHex: '#dc4a38', towelHex: '#2e82b5', pair: false },
    { x: -5.4, z: 6.6, stripeHex: '#2075b2', towelHex: '#e26a48', pair: true },
    { x: 5.4, z: 6.6, stripeHex: '#e2a82a', towelHex: '#288f8a', pair: true },
    { x: 11.4, z: 6.2, stripeHex: '#258c86', towelHex: '#df5640', pair: false },
  ];
  for (const p of parasols) {
    addBeachParasol(b, { x: p.x, z: p.z, y: Y0, radius: 1.62, height: 2.50, stripeHex: p.stripeHex });
    if (p.pair) {
      addSunLounger(b, { x: p.x - 0.92, z: p.z + 0.75, y: Y0, ry: 0.14, towelHex: p.towelHex });
      addSunLounger(b, { x: p.x + 0.92, z: p.z + 0.75, y: Y0, ry: -0.14, towelHex: p.stripeHex });
    } else {
      addSunLounger(b, { x: p.x, z: p.z + 0.80, y: Y0, ry: 0, towelHex: p.towelHex });
    }
  }

  // Coastal promenade benches + warm evening promenade lantern posts.
  addBeachBench(b, { x: -11.2, z: 0.5, y: deckY, ry: 0, length: 2.1 });
  addBeachBench(b, { x: 0.0, z: -0.4, y: deckY, ry: 0, length: 2.2 });
  addBeachBench(b, { x: 11.4, z: 0.5, y: deckY, ry: 0, length: 2.1 });

  addCoastalLamp(b, { x: -14.2, z: 1.6, y: deckY, height: 3.3, style: 'post' });
  addCoastalLamp(b, { x: -5.2, z: 1.7, y: deckY, height: 3.3, style: 'post' });
  addCoastalLamp(b, { x: 5.2, z: 1.7, y: deckY, height: 3.3, style: 'post' });
  addCoastalLamp(b, { x: 14.2, z: 1.6, y: deckY, height: 3.3, style: 'post' });

  // Coastal Korean pine trees (해송) framing the landward edge.
  addKoreanPine(b, { x: -13.6, z: -6.8, y: deckY, scale: 0.92, leanX: 0.45, leanZ: 0.35, seed: 821, detail: 'low' });
  addKoreanPine(b, { x: 13.8, z: -6.9, y: deckY, scale: 0.88, leanX: -0.50, leanZ: 0.30, seed: 822, detail: 'low' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/shared-kr-beach-pavilion.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'kr_beach_pav', outPath });
  return {
    variant: 'pavilion',
    id: 'shared-kr-beach-pavilion',
    glb: 'models/heroes/shared-kr-beach-pavilion.glb',
    nameKo: '한국 해수욕장 중앙 해변 광장과 전망 망루',
    nameEn: 'Korean Beach Central Plaza & Lifeguard Watchtower Archetype',
    repOrigin: [129.1604, 35.1587],
    stats,
    baseColl: [
      [-9.2, -3.6, -5.4, -0.4, round2(stats.maxY)],
      [-0.4, 12.0, -6.5, -0.4, 6.4],
      [-15.1, 15.1, -8.9, 2.2, 2.1],
    ],
    notes: 'Original reusable procedural GLB archetype of a Korean swimming beach central plaza, 2-story white-and-blue coastal lifeguard watchtower, and wave-roof beach shower and changing pavilion, generated by scripts/gen-reusable-kr-beaches.mjs. Features a deep coastal sand-and-stone foundation skirt down to -5.5 m, elevated honey-cedar timber beach promenade deck with seaward stairs and railings, 2-story braced lifeguard watchtower (10.5 m total height) with external stair, lifebuoy ring, glowing observation cabin, marine sun-visor roof and top beacon mast, curved sinusoidal wave-roof shower and changing pavilion with outdoor rinse posts, striped beach parasols and wooden sun loungers, coastal Korean pine trees, and warm evening promenade lantern posts. Shared across real Korean beach placements in scripts/regional-landmarks/reusable/beaches.json (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// Archetype 2: shared-kr-beach-boardwalk.glb
// Korean Beach Timber Viewing Boardwalk & Sculptural Photo Plaza
// Target: ~50-80 KB, height ~7.5 m, footprint ~32 m x 20 m, 2 draw calls
// ============================================================================
async function buildBeachBoardwalk() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.06 },
    emissive: [0.98, 0.78, 0.36],
    seed: 851,
  });

  // Coastal terrace base at Y0 = 1.5 m; deep stone retaining skirt drops to -5.5 m.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -15.2, x1: 15.2, z0: -9.2, z1: 9.2,
    topY: Y0, skirtDepth: 7.0,
    topHex: '#dcd0b8', sideHex: '#7c776e', copingHex: '#bab3a7',
    batter: 0.75, courses: 2, topSurface: true,
  });

  // Landscaped coastal dune grass pockets at back left & right corners.
  addBox(b, -14.8, -8.2, Y0, Y0 + 0.16, -8.8, -4.4, '#56723c', 0);
  addBox(b, 8.2, 14.8, Y0, Y0 + 0.16, -8.8, -4.4, '#526d39', 0);
  // Coastal boulders along dune planter edges.
  for (const rk of [
    { x: -13.6, z: -4.8, rx: 1.05, ry: 0.62, rz: 0.90, seed: 861 },
    { x: 13.4, z: -4.7, rx: 1.10, ry: 0.65, rz: 0.92, seed: 862 },
  ]) {
    addBlob(b, {
      x: rk.x, y: Y0 + 0.18, z: rk.z, rx: rk.rx, ry: rk.ry, rz: rk.rz,
      shadeHex: '#52565c', midHex: '#6c7076', sunHex: '#898d93',
      jit: 0.16, sub: 0, flattenBottom: 0.65, seed: rk.seed,
    });
  }

  // Broad lower wooden coastal boardwalk plaza (deck1 = Y0 + 0.38).
  const deck1 = Y0 + 0.38;
  addBox(b, -14.4, 14.4, Y0, deck1 - 0.06, -4.5, 4.4, '#5c422c', 0, { top: false });
  addBox(b, -14.5, 14.5, deck1 - 0.06, deck1, -4.6, 4.5, '#a87645', 0);
  // Central back entry walkway joining the boardwalk from landward side (-Z).
  addBox(b, -5.2, 5.2, Y0, deck1, -8.8, -4.5, '#b8b2a6', 0);

  // Stepped elevated seaward viewing overlook terrace jutting out toward +Z (deck2 = Y0 + 0.90).
  const deck2 = Y0 + 0.90;
  addBox(b, -8.6, 8.6, deck1, deck2 - 0.06, 0.2, 8.2, '#5a3f29', 0, { top: false });
  addBox(b, -8.7, 8.7, deck2 - 0.06, deck2, 0.1, 8.3, '#b5824d', 0);
  // Stepped wooden plaza stairs rising from lower deck1 to upper viewing terrace deck2.
  for (let s = 0; s < 3; s++) {
    const sy1 = deck1 + (s + 1) * ((deck2 - deck1) / 3);
    const sz0 = -1.1 + s * 0.42;
    addBox(b, -5.6, 5.6, deck1, sy1, sz0, 0.2, s % 2 === 0 ? '#be8b56' : '#a77442', 0);
  }
  // Subtle warm step edge LED strip on the elevated boardwalk stairs (glow).
  b.pushQuad(BUCKET.GLOW, [-5.4, deck2 - 0.07, 0.08], [5.4, deck2 - 0.07, 0.08], [5.4, deck2 - 0.02, 0.08], [-5.4, deck2 - 0.02, 0.08], '#ffe298');

  // Timber and dark-steel safety railings wrapping the stepped boardwalk and seaward overlook.
  const railSegments = [
    // Seaward overlook front (+Z) and sides.
    [-8.6, 8.20, 8.6, 8.20, deck2],
    [-8.6, 0.20, -8.6, 8.20, deck2],
    [8.6, 0.20, 8.6, 8.20, deck2],
    // Lower boardwalk wings seaward edge and ends.
    [-14.4, 4.40, -8.7, 4.40, deck1],
    [8.7, 4.40, 14.4, 4.40, deck1],
    [-14.4, -4.50, -14.4, 4.40, deck1],
    [14.4, -4.50, 14.4, 4.40, deck1],
  ];
  for (const [x0, z0, x1, z1, yBase] of railSegments) {
    const dx = x1 - x0, dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const nPosts = Math.max(2, Math.round(len / 2.8) + 1);
    addTriStrut(b, [x0, yBase + 0.98, z0], [x1, yBase + 0.98, z1], 0.052, '#8b5d34', 0);
    addTriStrut(b, [x0, yBase + 0.56, z0], [x1, yBase + 0.56, z1], 0.026, '#39414a', 0);
    addTriStrut(b, [x0, yBase + 0.28, z0], [x1, yBase + 0.28, z1], 0.026, '#39414a', 0);
    for (let i = 0; i < nPosts; i++) {
      const t = i / (nPosts - 1);
      const px = x0 + dx * t;
      const pz = z0 + dz * t;
      addTriStrut(b, [px, yBase, pz], [px, yBase + 1.00, pz], 0.048, '#5a3d26', 0);
    }
  }

  // Sculptural curved white beach entrance & photo arch frame rising to maxY = 7.50 m!
  // Base sits on deck2 (2.40 m) + archH 5.10 m = 7.50 m exact!
  addSculpturalPhotoArch(b, {
    cx: 0, cz: 3.1, yBase: deck2, span: 8.6, archH: 5.10, depth: 1.15, segs: 14,
    outerHex: '#f5f4f0', innerHex: '#247bb4', glowHex: '#ffe39c',
  });

  // Coastal benches arranged on both the viewing overlook and lower boardwalk wings.
  addBeachBench(b, { x: -5.2, z: 6.2, y: deck2, ry: 0, length: 2.1 });
  addBeachBench(b, { x: 5.2, z: 6.2, y: deck2, ry: 0, length: 2.1 });
  addBeachBench(b, { x: -11.6, z: 2.4, y: deck1, ry: 0, length: 2.1 });
  addBeachBench(b, { x: 11.6, z: 2.4, y: deck1, ry: 0, length: 2.1 });

  // Maritime rescue buoy stand (인명구조함) on the east boardwalk wing.
  const rx = 10.6;
  const rz = -1.6;
  addTriStrut(b, [rx - 0.55, deck1, rz], [rx - 0.55, deck1 + 2.35, rz], 0.052, '#d9dce0', 0);
  addTriStrut(b, [rx + 0.55, deck1, rz], [rx + 0.55, deck1 + 2.35, rz], 0.052, '#d9dce0', 0);
  addBox(b, rx - 0.62, rx + 0.62, deck1 + 1.85, deck1 + 2.32, rz - 0.06, rz + 0.06, '#e0422f', 0);
  addBox(b, rx - 0.44, rx + 0.44, deck1 + 0.42, deck1 + 1.28, rz - 0.20, rz + 0.20, '#e8b62c', 0);
  addLifebuoy(b, { x: rx, z: rz + 0.26, y: deck1 + 1.48, ry: 0, radius: 0.38 });

  // Carved granite coastal beach monument stele (해수욕장 표지석) on the west boardwalk wing.
  const mx = -10.8;
  const mz = -1.8;
  addBox(b, mx - 1.35, mx + 1.35, deck1, deck1 + 0.34, mz - 0.72, mz + 0.72, '#aba499', 0);
  addTaperedBox(b, mx - 1.05, mx + 1.05, mz - 0.40, mz + 0.40, mx - 0.88, mx + 0.88, mz - 0.30, mz + 0.30, deck1 + 0.34, deck1 + 2.45, '#c4beb2', true, 0);
  // Dark engraved granite inscription plaque + subtle warm uplight accent.
  b.pushQuad(0, [mx - 0.66, deck1 + 0.78, mz + 0.37], [mx + 0.66, deck1 + 0.78, mz + 0.37], [mx + 0.62, deck1 + 2.15, mz + 0.33], [mx - 0.62, deck1 + 2.15, mz + 0.33], '#383d44');
  b.pushQuad(BUCKET.GLOW, [mx - 0.60, deck1 + 0.36, mz + 0.44], [mx + 0.60, deck1 + 0.36, mz + 0.44], [mx + 0.60, deck1 + 0.46, mz + 0.44], [mx - 0.60, deck1 + 0.46, mz + 0.44], '#ffe299');

  // Warm deck perimeter bollard lamps + twin tall promenade lamps framing the entry plaza.
  addCoastalLamp(b, { x: -8.1, z: 7.7, y: deck2, style: 'bollard' });
  addCoastalLamp(b, { x: 8.1, z: 7.7, y: deck2, style: 'bollard' });
  addCoastalLamp(b, { x: -13.8, z: 3.9, y: deck1, style: 'bollard' });
  addCoastalLamp(b, { x: 13.8, z: 3.9, y: deck1, style: 'bollard' });
  addCoastalLamp(b, { x: -5.0, z: -4.2, y: deck1, height: 3.4, style: 'post' });
  addCoastalLamp(b, { x: 5.0, z: -4.2, y: deck1, height: 3.4, style: 'post' });

  // Coastal pine clusters anchored in the back dune beds.
  addKoreanPine(b, { x: -11.6, z: -6.8, y: Y0 + 0.14, scale: 0.90, leanX: 0.55, leanZ: 0.25, seed: 871, detail: 'low' });
  addKoreanPine(b, { x: 11.4, z: -6.7, y: Y0 + 0.14, scale: 0.94, leanX: -0.45, leanZ: 0.30, seed: 872, detail: 'low' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/shared-kr-beach-boardwalk.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'kr_beach_bw', outPath });
  return {
    variant: 'boardwalk',
    id: 'shared-kr-beach-boardwalk',
    glb: 'models/heroes/shared-kr-beach-boardwalk.glb',
    nameKo: '한국 해변 목재 전망 데크와 포토 광장',
    nameEn: 'Korean Beach Timber Viewing Boardwalk & Photo Plaza Archetype',
    repOrigin: [129.1186, 35.1532],
    stats,
    baseColl: [
      [-8.7, 8.7, 0.1, 8.3, 2.6],
      [-14.5, 14.5, -4.6, 4.5, 2.1],
      [-4.6, 4.6, 2.3, 3.9, round2(stats.maxY)],
    ],
    notes: 'Original reusable procedural GLB archetype of a Korean coastal timber viewing boardwalk and sculptural beach photo plaza, generated by scripts/gen-reusable-kr-beaches.mjs. Features a deep stone retaining foundation skirt down to -5.5 m, broad two-tier stepped honey-cedar boardwalk plaza and cantilevered ocean overlook terrace with timber safety railings, sculptural curved white beach entrance and photo arch frame (7.5 m total height) with ocean-blue inner soffit and continuous warm evening LED ribbon, coastal viewing benches, red-and-yellow maritime rescue buoy stand, granite beach monument stele, coastal Korean pine clusters, and warm deck perimeter bollard and promenade lamps. Shared across real Korean beach placements in scripts/regional-landmarks/reusable/beaches.json (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// Archetype 3: shared-kr-beach-surf.glb
// Korean Surfing Beach Lounge Deck & Modular Surf Club Base
// Target: ~50-80 KB, height ~7.8 m, footprint ~30 m x 20 m, 2 draw calls
// ============================================================================
async function buildBeachSurf() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.70, metal: 0.10 },
    emissive: [0.98, 0.78, 0.36],
    seed: 901,
  });

  // Ground sand terrace at Y0 = 1.5 m; deep sand-and-timber seawall skirt drops to -5.5 m.
  const Y0 = 1.5;
  addTerrainPlinthSkirt(b, {
    x0: -14.2, x1: 14.2, z0: -9.2, z1: 9.2,
    topY: Y0, skirtDepth: 7.0,
    topHex: '#e2d3b5', sideHex: '#79654e', copingHex: '#9d764c',
    batter: 0.75, courses: 2, topSurface: true,
  });

  // Sun-bleached coastal timber lounge sun deck spanning central and seaward areas.
  const deckY = Y0 + 0.34;
  addBox(b, -12.6, 12.6, Y0, deckY - 0.06, -7.8, 5.2, '#5c422c', 0, { top: false });
  addBox(b, -12.7, 12.7, deckY - 0.06, deckY, -7.9, 5.3, '#b58755', 0);
  // Timber entrance steps down to sandy surf launch apron (+Z).
  addBox(b, -6.4, 6.4, Y0, deckY - 0.14, 5.2, 6.0, '#a57646', 0);

  // Colorful modular coastal surf-club base (coral / teal / white stacked pavilion).
  // Ground-floor left teal surf-gear & board rental module (-6.2..-0.2, z -6.6..-2.0).
  const yL1Top = deckY + 2.95; // 4.79 m
  addBox(b, -6.4, -0.2, deckY, yL1Top, -6.6, -2.0, '#2a8589', 0);
  // Corrugated dark-steel top/bottom trim + crisp open sliding doorway.
  addBox(b, -6.46, -0.14, yL1Top - 0.20, yL1Top + 0.06, -6.66, -1.94, '#2d3742', 0);
  b.pushQuad(0, [-5.4, deckY + 0.04, -1.97], [-1.2, deckY + 0.04, -1.97], [-1.2, deckY + 2.38, -1.97], [-5.4, deckY + 2.38, -1.97], '#273642');
  b.pushQuad(BUCKET.GLOW, [-5.2, deckY + 0.14, -1.95], [-1.4, deckY + 0.14, -1.95], [-1.4, deckY + 2.28, -1.95], [-5.2, deckY + 2.28, -1.95], '#ffe399');

  // Ground-floor right white surf-cafe & beverage counter module (0.4..6.6, z -6.6..-2.2).
  addBox(b, 0.4, 6.6, deckY, yL1Top, -6.6, -2.2, '#f2efe8', 0);
  addBox(b, 0.34, 6.66, yL1Top - 0.20, yL1Top + 0.06, -6.66, -2.14, '#2d3742', 0);
  // Warm glowing cafe service counter window + cedar counter bar + 3 bar stools.
  b.pushQuad(BUCKET.GLOW, [1.2, deckY + 1.05, -2.17], [5.8, deckY + 1.05, -2.17], [5.8, deckY + 2.42, -2.17], [1.2, deckY + 2.42, -2.17], '#ffe6a3');
  addBox(b, 1.0, 6.0, deckY + 0.94, deckY + 1.06, -2.22, -1.55, '#a46f3c', 0);
  for (const bx of [1.8, 3.5, 5.2]) {
    addTriStrut(b, [bx, deckY, -1.25], [bx, deckY + 0.72, -1.25], 0.045, '#333b44', 0);
    addBox(b, bx - 0.22, bx + 0.22, deckY + 0.70, deckY + 0.77, -1.47, -1.03, '#b8834d', 0);
  }

  // Offset cantilevered 2nd-story coral-terracotta rooftop surf lounge module!
  // Shifts slightly seaward (-2.2..5.8, z -6.4..-0.4) to form a bold cantilevered shaded terrace below.
  const yL2Base = yL1Top + 0.06; // 4.85 m
  const yL2Top = yL2Base + 2.65; // 7.50 m
  addBox(b, -2.4, 5.8, yL2Base, yL2Top, -6.4, -0.4, '#d96348', 0);
  addBox(b, -2.48, 5.88, yL2Top - 0.18, yL2Top + 0.08, -6.48, -0.32, '#2d3742', 0);
  // Cantilevered steel V-column supporting the seaward overhang corner.
  addTriStrut(b, [5.2, deckY, -0.6], [5.2, yL2Base, -0.6], 0.095, '#343d48', 0);
  addTriStrut(b, [-2.0, deckY, -0.6], [-2.0, yL2Base, -0.6], 0.095, '#343d48', 0);
  // Panoramic ocean-facing lounge picture window (glow) + timber slat sunscreen louvers.
  b.pushQuad(0, [-1.75, yL2Base + 0.42, -0.37], [5.15, yL2Base + 0.42, -0.37], [5.15, yL2Base + 2.24, -0.37], [-1.75, yL2Base + 2.24, -0.37], '#2d3742');
  b.pushQuad(BUCKET.GLOW, [-1.62, yL2Base + 0.52, -0.35], [5.02, yL2Base + 0.52, -0.35], [5.02, yL2Base + 2.14, -0.35], [-1.62, yL2Base + 2.14, -0.35], '#ffe4a0');
  // Open rooftop sun-terrace deck over the teal left module (-6.4..-2.4) with pergola & railing.
  addBox(b, -6.35, -2.4, yL2Base, yL2Base + 0.12, -6.4, -1.95, '#b68652', 0);
  addBox(b, -6.32, -2.45, yL2Base + 1.00, yL2Base + 1.08, -2.06, -1.96, '#2f3742', 0);
  addBox(b, -6.32, -6.22, yL2Base + 1.00, yL2Base + 1.08, -6.36, -1.96, '#2f3742', 0);
  for (const [px, pz] of [[-6.26, -2.0], [-4.3, -2.0], [-6.26, -4.2], [-6.26, -6.3]]) {
    addTriStrut(b, [px, yL2Base + 0.10, pz], [px, yL2Base + 1.06, pz], 0.04, '#363f4a', 0);
  }
  // Shaded rooftop timber pergola beams extending from coral lounge over the terrace.
  for (let pz = -6.0; pz <= -2.4; pz += 1.2) {
    addBox(b, -6.2, -2.35, yL2Top - 0.24, yL2Top - 0.12, pz - 0.06, pz + 0.06, '#a97441', 0);
  }
  addTriStrut(b, [-6.15, yL2Base + 0.10, -2.10], [-6.15, yL2Top - 0.18, -2.10], 0.06, '#363f4a', 0);
  addTriStrut(b, [-6.15, yL2Base + 0.10, -6.20], [-6.15, yL2Top - 0.18, -6.20], 0.06, '#363f4a', 0);

  // Rooftop surf-club wind-vane flag mast reaching maxY = 7.80 m!
  addTriStrut(b, [5.1, yL2Top, -0.8], [5.1, 7.80, -0.8], 0.045, '#d5dbe2', 0);
  b.pushQuad(0, [5.14, 7.20, -0.80], [6.15, 7.34, -0.68], [6.12, 7.68, -0.70], [5.14, 7.72, -0.80], '#2c9397');

  // External steel stairs on +X flank climbing to rooftop lounge access.
  addTriStrut(b, [7.0, deckY, -1.6], [7.0, yL2Base, -5.6], 0.065, '#343c46', 0);
  addTriStrut(b, [7.9, deckY, -1.6], [7.9, yL2Base, -5.6], 0.065, '#343c46', 0);
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    const sy = deckY + t * (yL2Base - deckY);
    const sz = -1.6 - t * 4.0;
    addBox(b, 7.0, 7.9, sy - 0.04, sy + 0.04, sz - 0.16, sz + 0.16, '#c6ccd2', 0);
  }

  // Timber A-frame surfboard rack on the right deck edge holding 6 colorful surfboards!
  const rkx = 9.8;
  const rkz = -1.8;
  addBox(b, rkx - 0.52, rkx + 0.52, deckY, deckY + 0.12, rkz - 2.6, rkz + 2.6, '#8f6036', 0);
  addTriStrut(b, [rkx - 0.44, deckY + 0.10, rkz - 2.4], [rkx - 0.44, deckY + 1.45, rkz - 2.4], 0.055, '#8f6036', 0);
  addTriStrut(b, [rkx - 0.44, deckY + 0.10, rkz + 2.4], [rkx - 0.44, deckY + 1.45, rkz + 2.4], 0.055, '#8f6036', 0);
  addTriStrut(b, [rkx - 0.44, deckY + 1.32, rkz - 2.45], [rkx - 0.44, deckY + 1.32, rkz + 2.45], 0.048, '#a87442', 0);
  const boardColors = ['#f2bd32', '#29989e', '#e36450', '#2b73ba', '#5cb37c', '#ee853b'];
  for (let i = 0; i < boardColors.length; i++) {
    const bz = rkz - 2.0 + i * 0.80;
    addSurfboard(b, {
      x: rkx + 0.06, z: bz, y: deckY + 0.12, ry: -Math.PI * 0.5,
      height: 2.15 + (i % 2) * 0.22, halfW: 0.26,
      hex: boardColors[i], stripeHex: '#f7f4ec',
    });
  }

  // Slatted cedar outdoor rinse shower booth on the left deck wing (-10.2, -3.2).
  const shx = -10.2;
  const shz = -3.2;
  addBox(b, shx - 1.35, shx + 1.35, deckY, deckY + 0.12, shz - 1.25, shz + 1.25, '#8c6038', 0);
  // 3 privacy cedar-slat walls (back, left, right) open toward +Z.
  addBox(b, shx - 1.30, shx + 1.30, deckY + 0.12, deckY + 2.25, shz - 1.22, shz - 1.08, '#9f6c3e', 0);
  addBox(b, shx - 1.30, shx - 1.16, deckY + 0.12, deckY + 2.25, shz - 1.22, shz + 1.10, '#ae7947', 0);
  addBox(b, shx + 1.16, shx + 1.30, deckY + 0.12, deckY + 2.25, shz - 1.22, shz + 1.10, '#ae7947', 0);
  addBox(b, shx - 1.34, shx + 1.34, deckY + 2.18, deckY + 2.28, shz - 1.26, shz + 1.14, '#2a8589', 0);
  // Twin stainless rinse shower heads inside booth.
  for (const ox of [shx - 0.55, shx + 0.55]) {
    addTriStrut(b, [ox, deckY + 0.12, shz - 0.98], [ox, deckY + 2.38, shz - 0.98], 0.036, '#d3d9df', 0);
    addTriStrut(b, [ox, deckY + 2.36, shz - 0.98], [ox, deckY + 2.28, shz - 0.65], 0.028, '#d3d9df', 0);
  }

  // Timber sun deck lounge parasols, benches, and warm evening string-lamp festoons!
  addBeachParasol(b, { x: -7.8, z: 2.6, y: deckY, radius: 1.55, height: 2.48, stripeHex: '#de6246' });
  addBeachParasol(b, { x: 0.2, z: 3.1, y: deckY, radius: 1.55, height: 2.48, stripeHex: '#288f94' });
  addBeachParasol(b, { x: 8.2, z: 2.6, y: deckY, radius: 1.55, height: 2.48, stripeHex: '#e6b032' });

  addBeachBench(b, { x: -7.8, z: 1.3, y: deckY, ry: 0, length: 2.0 });
  addBeachBench(b, { x: 0.2, z: 1.8, y: deckY, ry: 0, length: 2.2 });
  addBeachBench(b, { x: 8.2, z: 1.3, y: deckY, ry: 0, length: 2.0 });

  // String-lamp timber poles framing the lounge terrace + glowing catenary festoons!
  const lampPosts = [
    [-11.8, 4.7], [-4.2, 4.7], [4.2, 4.7], [11.8, 4.7],
  ];
  for (const [lx, lz] of lampPosts) {
    addTriStrut(b, [lx, deckY, lz], [lx, deckY + 3.45, lz], 0.068, '#5f432b', 0);
  }
  const yWire = deckY + 3.30;
  addStringLights(b, [-11.8, yWire, 4.7], [-4.2, yWire, 4.7], 0.42, 4);
  addStringLights(b, [-4.2, yWire, 4.7], [4.2, yWire, 4.7], 0.48, 5);
  addStringLights(b, [4.2, yWire, 4.7], [11.8, yWire, 4.7], 0.42, 4);
  addStringLights(b, [-4.2, yWire, 4.7], [-2.0, yL2Base + 0.10, -0.5], 0.36, 3);
  addStringLights(b, [4.2, yWire, 4.7], [5.2, yL2Base + 0.10, -0.5], 0.36, 3);

  // 2 wind-sculpted coastal Korean pines anchoring the rear sand edge.
  addKoreanPine(b, { x: -12.0, z: -6.8, y: Y0 + 0.05, scale: 0.86, leanX: 0.45, leanZ: 0.25, seed: 921, detail: 'low' });
  addKoreanPine(b, { x: 12.1, z: -6.7, y: Y0 + 0.05, scale: 0.88, leanX: -0.45, leanZ: 0.30, seed: 922, detail: 'low' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/shared-kr-beach-surf.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'kr_beach_surf', outPath });
  return {
    variant: 'surf',
    id: 'shared-kr-beach-surf',
    glb: 'models/heroes/shared-kr-beach-surf.glb',
    nameKo: '한국 서핑 해변 라운지 데크',
    nameEn: 'Korean Surfing Beach Lounge Deck Archetype',
    repOrigin: [128.7586, 37.9718],
    stats,
    baseColl: [
      [-6.5, 6.7, -6.7, -0.3, round2(stats.maxY)],
      [-11.6, -8.8, -4.5, -1.9, 4.2],
      [-12.7, 12.7, -7.9, 5.3, 2.0],
    ],
    notes: 'Original reusable procedural GLB archetype of a Korean surfing beach lounge deck and stacked modular surf-club base, generated by scripts/gen-reusable-kr-beaches.mjs. Features a deep coastal sand-and-timber skirt down to -5.5 m, sun-bleached timber lounge deck with beach steps, colorful stacked modular surf-club pavilion in seafoam-teal, crisp white, and cantilevered coral-terracotta (7.8 m total height with rooftop wind-vane mast), open beach cafe counter with bar stools, shaded rooftop terrace pergola, timber surfboard rack displaying 6 colorful surfboards, slatted cedar outdoor rinse shower booth, coastal parasols and lounge benches, coastal Korean pines, and warm evening catenary string-lamp festoons. Shared across real Korean surfing beach placements in scripts/regional-landmarks/reusable/beaches.json (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// 24 Famous Korean Beaches Nationwide (East, South, West, and Jeju Coasts)
// Coordinates are checked against world-static.json heroLandmarks (250 m
// default, exact separation for the mapped Gyeongpo hotel and its plaza).
// ============================================================================
const BEACH_SITES = [
  {
    id: 'beach-busan-haeundae',
    name: '부산 해운대 해수욕장 광장',
    enName: 'Busan Haeundae Beach Plaza',
    gu: '부산 해운대구',
    enGu: 'Haeundae-gu, Busan',
    lat: 35.1587,
    lon: 129.1604,
    variant: 'pavilion',
    ry: 0.25,
    scale: 1.05,
  },
  {
    id: 'beach-busan-gwangalli',
    name: '부산 광안리 해수욕장 광장',
    enName: 'Busan Gwangalli Beach Plaza',
    gu: '부산 수영구',
    enGu: 'Suyeong-gu, Busan',
    lat: 35.1532,
    lon: 129.1186,
    variant: 'boardwalk',
    ry: 0.55,
    scale: 1.04,
  },
  {
    id: 'beach-busan-dadaepo',
    name: '부산 다대포 해수욕장 데크',
    enName: 'Busan Dadaepo Beach Boardwalk',
    gu: '부산 사하구',
    enGu: 'Saha-gu, Busan',
    lat: 35.0466,
    lon: 128.9661,
    variant: 'boardwalk',
    ry: -0.60,
    scale: 1.00,
  },
  {
    id: 'beach-busan-songjeong',
    name: '부산 송정 해수욕장 서핑광장',
    enName: 'Busan Songjeong Surf Beach Plaza',
    gu: '부산 해운대구',
    enGu: 'Haeundae-gu, Busan',
    lat: 35.1786,
    lon: 129.1997,
    variant: 'surf',
    ry: 0.65,
    scale: 1.00,
  },
  {
    id: 'beach-gangneung-gyeongpo',
    name: '강릉 경포 해수욕장 광장',
    enName: 'Gangneung Gyeongpo Beach Plaza',
    gu: '강원 강릉시',
    enGu: 'Gangneung, Gangwon',
    lat: 37.8057,
    lon: 128.9078,
    variant: 'pavilion',
    ry: 2.15,
    scale: 1.04,
  },
  {
    id: 'beach-gangneung-anmok',
    name: '강릉 안목 해변 데크',
    enName: 'Gangneung Anmok Beach Boardwalk',
    gu: '강원 강릉시',
    enGu: 'Gangneung, Gangwon',
    lat: 37.7726,
    lon: 128.9473,
    variant: 'boardwalk',
    ry: 2.20,
    scale: 0.98,
  },
  {
    id: 'beach-sokcho',
    name: '속초 해수욕장 광장',
    enName: 'Sokcho Beach Plaza',
    gu: '강원 속초시',
    enGu: 'Sokcho, Gangwon',
    // Placed on the northern sandy promenade of Sokcho Beach (> 330 m north of sokcho-eye-wheel).
    lat: 38.1933,
    lon: 128.6025,
    variant: 'pavilion',
    ry: 1.80,
    scale: 1.02,
  },
  {
    id: 'beach-yangyang-naksan',
    name: '양양 낙산 해수욕장 광장',
    enName: 'Yangyang Naksan Beach Plaza',
    gu: '강원 양양군',
    enGu: 'Yangyang, Gangwon',
    lat: 38.1153,
    lon: 128.6352,
    variant: 'pavilion',
    ry: 1.75,
    scale: 1.00,
  },
  {
    id: 'beach-yangyang-jukdo',
    name: '양양 죽도 서핑 해변',
    enName: 'Yangyang Jukdo Surf Beach',
    gu: '강원 양양군',
    enGu: 'Yangyang, Gangwon',
    lat: 37.9718,
    lon: 128.7586,
    variant: 'surf',
    ry: 1.90,
    scale: 1.04,
  },
  {
    id: 'beach-samcheok-maengbang',
    name: '삼척 맹방 해수욕장 데크',
    enName: 'Samcheok Maengbang Beach Boardwalk',
    gu: '강원 삼척시',
    enGu: 'Samcheok, Gangwon',
    lat: 37.3941,
    lon: 129.2225,
    variant: 'boardwalk',
    ry: 2.10,
    scale: 0.98,
  },
  {
    id: 'beach-pohang-yeongildae',
    name: '포항 영일대 해수욕장 광장',
    enName: 'Pohang Yeongildae Beach Plaza',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 36.0563,
    lon: 129.3782,
    variant: 'pavilion',
    ry: 0.90,
    scale: 1.02,
  },
  {
    id: 'beach-ulsan-jinha',
    name: '울산 진하 해수욕장 서핑광장',
    enName: 'Ulsan Jinha Surf Beach Plaza',
    gu: '울산 울주군',
    enGu: 'Ulju, Ulsan',
    lat: 35.3834,
    lon: 129.3463,
    variant: 'surf',
    ry: 1.35,
    scale: 0.98,
  },
  {
    id: 'beach-geoje-hakdong',
    name: '거제 학동 흑진주 몽돌해변 데크',
    enName: 'Geoje Hakdong Black Pebble Beach Boardwalk',
    gu: '경남 거제시',
    enGu: 'Geoje, Gyeongnam',
    lat: 34.7736,
    lon: 128.6409,
    variant: 'boardwalk',
    ry: 0.70,
    scale: 0.96,
  },
  {
    id: 'beach-namhae-sangju',
    name: '남해 상주 은모래비치 광장',
    enName: 'Namhae Sangju Silver Sand Beach Plaza',
    gu: '경남 남해군',
    enGu: 'Namhae, Gyeongnam',
    lat: 34.7196,
    lon: 127.9885,
    variant: 'pavilion',
    ry: 0.05,
    scale: 0.98,
  },
  {
    id: 'beach-yeosu-manseongni',
    name: '여수 만성리 검은모래해변 데크',
    enName: 'Yeosu Manseongni Black Sand Beach Boardwalk',
    gu: '전남 여수시',
    enGu: 'Yeosu, Jeonnam',
    lat: 34.7764,
    lon: 127.7445,
    variant: 'boardwalk',
    ry: 1.50,
    scale: 0.96,
  },
  {
    id: 'beach-wando-sinji',
    name: '완도 신지 명사십리 해수욕장',
    enName: 'Wando Sinji Myeongsasimni Beach Plaza',
    gu: '전남 완도군',
    enGu: 'Wando, Jeonnam',
    lat: 34.3266,
    lon: 126.8141,
    variant: 'pavilion',
    ry: 0.10,
    scale: 1.00,
  },
  {
    id: 'beach-boryeong-daecheon',
    name: '보령 대천 해수욕장 광장',
    enName: 'Boryeong Daecheon Beach Plaza',
    gu: '충남 보령시',
    enGu: 'Boryeong, Chungnam',
    lat: 36.3065,
    lon: 126.5159,
    variant: 'pavilion',
    ry: -1.35,
    scale: 1.05,
  },
  {
    id: 'beach-taean-mallipo',
    name: '태안 만리포 해수욕장 서핑광장',
    enName: 'Taean Mallipo Surf Beach Plaza',
    gu: '충남 태안군',
    enGu: 'Taean, Chungnam',
    // Placed along the northern dry sandy crescent of Mallipo Beach (> 440 m from npark-taeanhaean-mallipo).
    lat: 36.7903,
    lon: 126.1450,
    variant: 'surf',
    ry: -1.85,
    scale: 1.00,
  },
  {
    id: 'beach-incheon-eurwangni',
    name: '인천 을왕리 해수욕장 광장',
    enName: 'Incheon Eurwangni Beach Plaza',
    gu: '인천 중구',
    enGu: 'Jung-gu, Incheon',
    lat: 37.4472,
    lon: 126.3728,
    variant: 'pavilion',
    ry: -1.20,
    scale: 1.00,
  },
  {
    id: 'beach-jeju-hyeopjae',
    name: '제주 협재 해수욕장 광장',
    enName: 'Jeju Hyeopjae Beach Plaza',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.3942,
    lon: 126.2397,
    variant: 'pavilion',
    ry: -2.40,
    scale: 1.00,
  },
  {
    id: 'beach-jeju-hamdeok',
    name: '제주 함덕 해수욕장 데크',
    enName: 'Jeju Hamdeok Beach Boardwalk',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.5431,
    lon: 126.6692,
    variant: 'boardwalk',
    ry: 3.10,
    scale: 1.02,
  },
  {
    id: 'beach-jeju-woljeong',
    name: '제주 월정리 서핑 해변',
    enName: 'Jeju Woljeongni Surf Beach',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.5563,
    lon: 126.7960,
    variant: 'surf',
    ry: 2.85,
    scale: 0.98,
  },
  {
    id: 'beach-jeju-jungmun',
    name: '서귀포 중문 색달 해수욕장 서핑광장',
    enName: 'Seogwipo Jungmun Saekdal Surf Beach Plaza',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.2452,
    lon: 126.4114,
    variant: 'surf',
    ry: -0.25,
    scale: 1.02,
  },
  {
    id: 'beach-buan-byeonsan',
    name: '부안 변산 해수욕장 데크',
    enName: 'Buan Byeonsan Beach Boardwalk',
    gu: '전북 부안군',
    enGu: 'Buan, Jeonbuk',
    lat: 35.6787,
    lon: 126.5305,
    variant: 'boardwalk',
    ry: -2.10,
    scale: 0.98,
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
  // Step 1: Build the 3 reusable Korean beach GLB archetypes.
  const built = [
    await buildBeachPavilion(),
    await buildBeachBoardwalk(),
    await buildBeachSurf(),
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
      `[BEACH-GLB] ${a.id}: tris=${a.stats.triangles}, bytes=${a.stats.bytes} (${(a.stats.bytes / 1024).toFixed(1)} KB), `
      + `draws=${a.stats.drawCalls}, minY=${round2(a.stats.minY)}, maxY=${round2(a.stats.maxY)}, `
      + `span=${round2(a.stats.spanX)}x${round2(a.stats.spanZ)}m`
    );
  }

  // Step 3: Validate uniqueness and >= 250 m clearance against existing world-static.json heroLandmarks
  // (excluding own beach IDs so the generator script remains idempotent after integration).
  const ws = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/world-static.json'), 'utf8'));
  const ownIds = new Set(BEACH_SITES.map(s => s.id));
  const otherExisting = ws.heroLandmarks.filter(h => !ownIds.has(h.id));
  const existingNames = new Set(otherExisting.map(h => h.name));
  const existingXZ = otherExisting.map(h => ({ id: h.id, radius: h.exclusionRadius, xz: latLonToXZ(h.lat, h.lon, REPO_ROOT) }));

  const seenIds = new Set();
  const seenNames = new Set();
  const seenEnNames = new Set();
  const siteXZ = BEACH_SITES.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));

  for (let i = 0; i < BEACH_SITES.length; i++) {
    const s = BEACH_SITES[i];
    if (seenIds.has(s.id)) {
      throw new Error(`Duplicate beach id: ${s.id}`);
    }
    if (seenNames.has(s.name) || existingNames.has(s.name)) {
      throw new Error(`Duplicate beach Korean name: ${s.name}`);
    }
    if (seenEnNames.has(s.enName)) {
      throw new Error(`Duplicate beach English name: ${s.enName}`);
    }
    seenIds.add(s.id);
    seenNames.add(s.name);
    seenEnNames.add(s.enName);

    const [x, z] = siteXZ[i];
    for (const ex of existingXZ) {
      const d = Math.hypot(x - ex.xz[0], z - ex.xz[1]);
      // Skybay (OSM way 669271012) is across the road from the pavilion.
      // Pin the mapped separation and keep both exclusion discs apart.
      if (s.id === 'beach-gangneung-gyeongpo' && ex.id === 'gangneung-skybay') {
        if (!(Math.abs(d - 157.34) < 0.1 && d > ex.radius + 18)) throw new Error('Gyeongpo plaza and hotel no longer match the mapped gap');
      } else if (d < MIN_CLEARANCE_M) {
        throw new Error(`${s.id} is only ${d.toFixed(1)} m from existing landmark ${ex.id} (< ${MIN_CLEARANCE_M} m)`);
      }
    }
    for (let j = i + 1; j < BEACH_SITES.length; j++) {
      const d = Math.hypot(x - siteXZ[j][0], z - siteXZ[j][1]);
      if (d < MIN_CLEARANCE_M) {
        throw new Error(`${s.id} is only ${d.toFixed(1)} m from ${BEACH_SITES[j].id} (< ${MIN_CLEARANCE_M} m)`);
      }
    }
  }

  // Step 4: Sample real Terrarium DEM elevation for all 24 Korean beach placements.
  const demVals = sampleDemPoints(siteXZ, DEM_CACHE_DIR);
  const combinedI18n = {};
  const landmarks = [];

  for (let i = 0; i < BEACH_SITES.length; i++) {
    const s = BEACH_SITES[i];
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
        exclusionRadius: 18,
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
      treeClear: [s.lat, s.lon, 20, `해수욕장 ${s.name}`],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/beaches.json');
  const catalogDoc = {
    batch: 'reusable-kr-beaches',
    reusable: true,
    testFile: 'tests/reusable-kr-beaches.mjs',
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
  console.log(`[BEACH-CAT] Wrote ${landmarks.length} beach placements -> ${path.relative(REPO_ROOT, catalogPath)}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
