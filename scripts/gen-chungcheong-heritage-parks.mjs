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
function buildBuyeoGungnamji() {
  const b = createHeritageBuilder({ matteOpts: { rough: 0.74, metal: 0.03 }, emissive: [0.80, 0.62, 0.30], seed: 4101 });
  // y 0 is the bed of the mapped pond (meta.groundOffset). The game draws the pond surface itself, 1.15 m higher.
  const water = 1.15, lawn = 1.95, deck = 2.35, R = 11;
  // Round islet with a rubble retaining wall, coping stones and turf.
  const n = 36, rng = mulberry32(4102);
  const rim = (i, r, y) => [Math.cos((i / n) * Math.PI * 2) * r, y, Math.sin((i / n) * Math.PI * 2) * r];
  const stones = ['#8d877c', '#a09a8d', '#7b766c', '#b0a99b', '#958d7f'];
  for (let i = 0; i < n; i++) {
    b.pushQuad(BUCKET.MATTE, rim(i + 1, R + 0.5, -5), rim(i, R + 0.5, -5), rim(i, R + 0.1, water - 0.3), rim(i + 1, R + 0.1, water - 0.3), '#6d685f');
    for (let k = 0; k < 3; k++) {
      const h = (lawn - water + 0.3) / 3, y = water - 0.3 + k * h;
      b.pushQuad(BUCKET.MATTE, rim(i + 1, R + 0.1 - k * 0.03, y), rim(i, R + 0.1 - k * 0.03, y), rim(i, R + 0.07 - k * 0.03, y + h), rim(i + 1, R + 0.07 - k * 0.03, y + h), stones[Math.floor(rng() * 5)]);
    }
    b.pushQuad(BUCKET.MATTE, rim(i + 1, R + 0.01, lawn), rim(i, R + 0.01, lawn), rim(i, R - 0.55, lawn + 0.03), rim(i + 1, R - 0.55, lawn + 0.03), stones[Math.floor(rng() * 5)]);
    b.pushQuad(BUCKET.MATTE, rim(i + 1, R - 0.55, lawn + 0.03), rim(i, R - 0.55, lawn + 0.03), rim(i, 6, lawn + 0.05), rim(i + 1, 6, lawn + 0.05), i % 2 ? '#938f58' : '#898450');
    b.pushTri(BUCKET.MATTE, rim(i + 1, 6, lawn + 0.05), rim(i, 6, lawn + 0.05), [0, lawn + 0.06, 0], '#8f8a55');
    // Knee-high posts and rope round the turf, open where the bridge arrives.
    const a = rim(i, R - 1.1, lawn), c = rim(i + 1, R - 1.1, lawn);
    if (i === 9) continue;
    addBox(b, a[0] - 0.06, a[0] + 0.06, lawn, lawn + 0.42, a[2] - 0.06, a[2] + 0.06, '#5d4a38');
    if (i !== 8) addStrut(b, [a[0], lawn + 0.34, a[2]], [c[0], lawn + 0.34, c[2]], 0.025, '#8f8470');
  }

  // Poryongjeong: one storey, three bays wide and two deep, open on all sides, hip-and-gable tiled roof.
  const cx = [-3.75, -1.25, 1.25, 3.75], cz = [-2.7, 0, 2.7], red = '#a8352a', wood = '#a08a6e';
  addBox(b, -4.75, 4.75, lawn - 0.1, deck - 0.22, -3.7, 3.7, '#a39d91');
  addBox(b, -4.55, 4.55, deck - 0.22, deck, -3.5, 3.5, wood);
  for (const x of cx) for (const z of cz) {
    if (!z && Math.abs(x) < 2) continue;
    addPolyFrustum(b, { cx: x, cz: z, y0: deck, y1: deck + 0.14, r0: 0.27, r1: 0.24, sides: 8, hex: '#b9b3a7' });
    addPolyFrustum(b, { cx: x, cz: z, y0: deck + 0.14, y1: deck + 2.75, r0: 0.19, r1: 0.17, sides: 8, hex: red, capTop: false });
  }
  const eave = deck + 3.05, ex = 6, ez = 4.8, lift = 0.5;
  addDancheongBand(b, { halfX: 3.75, halfZ: 2.7, y0: deck + 2.3, height: 0.8, dapoCountX: 7, dapoCountZ: 5 });
  addPaljakRoof(b, { eaveX: ex, eaveZ: ez, ridgeX: 3.55, eaveH: eave, ridgeH: deck + 5.45, eaveLift: lift, xSegs: 10, zSegs: 4 });
  // Boarded soffit between the wall plate and the curved eaves, with rafter ends.
  const under = x => eave + lift * (x / ex) ** 2 - 0.24, plate = deck + 3.02;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const u = -1 + i / 5, v = u + 0.2;
      const q = [[u * ex, under(u * ex), s * ez], [v * ex, under(v * ex), s * ez], [v * 3.75, plate, s * 2.7], [u * 3.75, plate, s * 2.7]];
      b.pushQuad(BUCKET.MATTE, ...(s < 0 ? q : q.reverse()), i % 2 ? '#3f7a67' : '#376f5e');
      for (const f of [u + 0.05, u + 0.15]) addStrut(b, [f * 3.9, plate - 0.06, s * 2.85], [f * ex, under(f * ex) - 0.05, s * (ez - 0.08)], 0.06, '#8f3a2c');
    }
    const q = [[s * ex, under(ex), -ez], [s * ex, under(ex), ez], [s * 3.75, plate, 2.7], [s * 3.75, plate, -2.7]];
    b.pushQuad(BUCKET.MATTE, ...(s > 0 ? q : q.reverse()), '#3b7562');
    for (let k = -4; k <= 4; k++) addStrut(b, [s * 3.9, plate - 0.06, k * 0.66], [s * (ex - 0.08), under(ex) - 0.05, k * 1.1], 0.06, '#8f3a2c');
  }
  addBox(b, -3.7, 3.7, plate - 0.04, plate, -2.65, 2.65, '#3b7562');
  // Name board in the middle bay under the south eaves. Lettering is left out.
  addBox(b, -0.85, 0.85, deck + 2.32, deck + 2.86, 2.98, 3.06, '#26352f');
  addBox(b, -0.75, 0.75, deck + 2.39, deck + 2.79, 3.06, 3.09, '#e6e0cf');
  // Low red railing just outside the columns, open in the middle of the south side.
  const rail = (x0, z0, x1, z1) => {
    const m = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.62)), at = (t, y) => [x0 + (x1 - x0) * t, deck + y, z0 + (z1 - z0) * t];
    for (const [y, r, c] of [[0.1, 0.06, red], [0.42, 0.035, red], [0.74, 0.055, red]]) addStrut(b, at(0, y), at(1, y), r, c);
    const w = Math.abs(x1 - x0) > 0.1 ? [0, 0.03] : [0.03, 0];
    for (const f of [-1, 1]) {
      const q = [[0, 0.12], [1, 0.12], [1, 0.4], [0, 0.4]].map(([t, y]) => { const p = at(t, y); return [p[0] + w[0] * f, p[1], p[2] + w[1] * f]; });
      b.pushQuad(BUCKET.MATTE, ...((w[0] ? -f : f) > 0 ? q : q.reverse()), '#2f6d57');
    }
    for (let k = 0; k <= m; k++) { const p = at(k / m, 0); addBox(b, p[0] - 0.045, p[0] + 0.045, deck, deck + 0.8, p[2] - 0.045, p[2] + 0.045, red); }
  };
  rail(-4.4, 3.35, -1.3, 3.35); rail(1.3, 3.35, 4.4, 3.35); rail(-4.4, -3.35, 4.4, -3.35); rail(-4.4, -3.35, -4.4, 3.35); rail(4.4, -3.35, 4.4, 3.35);

  // Long straight timber bridge to the south shore: red posts with green lotus-bud caps, green panels.
  const z0 = 3.5, z1 = 70.5, half = 1.35, bays = 30, step = (z1 - z0) / bays;
  for (let i = 0; i < 67; i++) addBox(b, -half, half, deck - 0.12, deck - 0.02, z0 + i, z0 + i + 0.985, ['#b7a68d', '#ab9a82', '#c0b098'][i % 3]);
  for (const s of [-1, 1]) {
    const x = s * (half + 0.06);
    addBox(b, x - 0.1, x + 0.1, deck - 0.42, deck - 0.04, z0, z1, '#8e2f26');
    for (let i = 0; i <= bays; i++) {
      const z = z0 + i * step;
      if (i > 2) {
        addBox(b, x - 0.12, x + 0.12, deck - 0.42, deck + 0.92, z - 0.12, z + 0.12, red);
        addPolyFrustum(b, { cx: x, cz: z, y0: deck + 0.92, y1: deck + 1.08, r0: 0.07, r1: 0.14, sides: 6, hex: '#2f7a53', capTop: false });
        addPolyFrustum(b, { cx: x, cz: z, y0: deck + 1.08, y1: deck + 1.24, r0: 0.14, r1: 0.04, sides: 6, hex: '#3b8a5f' });
        if (i % 3 === 0 && z > 12) addBox(b, x - 0.13, x + 0.13, -3, deck - 0.42, z - 0.13, z + 0.13, '#5c5348');
      }
      if (i < 3 || i === bays) continue;
      const a = z + 0.12, c = z + step - 0.12;
      addBox(b, x - 0.05, x + 0.05, deck + 0.66, deck + 0.8, a, c, red);
      addBox(b, x - 0.05, x + 0.05, deck + 0.1, deck + 0.2, a, c, red);
      addBox(b, x - 0.025, x + 0.025, deck + 0.2, deck + 0.66, a, c, '#37765a');
      for (const f of [-1, 1]) {
        const q = [[-0.42, 0.43], [0, 0.29], [0.42, 0.43], [0, 0.57]].map(([dz, y]) => [x + f * 0.032, deck + y, (a + c) / 2 + dz]);
        b.pushQuad(BUCKET.MATTE, ...(f < 0 ? q : q.reverse()), '#d8d3c0');
      }
    }
  }
  // Stone landing on the shore, three low steps.
  for (let k = 0; k < 3; k++) addBox(b, -1.6, 1.6, -3, 2.15 - 0.2 * k, z1 + k, z1 + k + 1, stones[k + 1]);
  return b;
}

// ============================================================================
// 2. Gongju Tomb of King Muryeong and Royal Tombs Park
// ============================================================================
function buildGongjuMuryeong(dem) {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.86, metal: 0.0 },
    emissive: [0.78, 0.60, 0.28],
    seed: 4201,
  });
  const rng = mulberry32(4202);
  const pick = list => list[Math.floor(rng() * list.length)];
  const bump = (x, z, cx, cz, h, s) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * s * s));
  // The sampled hillside falls about 11 m from the north edge to the paved apron.
  const ground = (x, z) => (z > 0 ? -0.2143 * z + 0.00255 * z * z : -0.205 * z) - 0.036 * x * (z > 10 ? Math.max(0.4, 1 - (z - 10) * 0.055) : 1);
  // One continuous sod body with the outline seen from above: a long west side,
  // a flat southern front and a rounded corner beside the path in the south-east.
  const N = 56;
  const rim = a => {
    const c = Math.cos(a), s = Math.sin(a), n = 2.8;
    return 1 / (Math.abs(c / (c > 0 ? 15.4 : 16.8)) ** n + Math.abs(s / (s > 0 ? 22.8 : 21)) ** n) ** (1 / n);
  };
  const DX = 7.4;
  const door = Math.atan2(21.4, DX);
  const DZ = Math.sin(door) * rim(door);
  const sod = (x, z, r) => {
    const rise = (1 - r ** 2.6) ** 0.8;
    return ground(x, z) + 0.42 + 2.5 * rise
      + rise * (bump(x, z, -4.5, -8, 3.6, 4.3) + bump(x, z, 4.4, 1.5, 3.6, 4) + bump(x, z, -6.5, 6, 1.2, 4.6) + bump(x, z, DX, DZ - 3, 2.6, 2.5));
  };
  const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  const dry = [0.27, 0.25, 0.075], lush = [.16,.163,.051];
  const pos = [], nor = [], col = [], idx = [];
  const rows = [0.004, 0.08, 0.16, 0.24, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.79, 0.85, 0.9, 0.94, 0.97, 0.99, 1];
  const at = (a, r) => { const q = r * rim(a); return [Math.cos(a) * q, Math.sin(a) * q]; };
  const Y = (x, z) => { const a = Math.atan2(z, x); return sod(x, z, Math.min(1, Math.hypot(x, z) / rim(a))); };
  for (const r of rows) for (let i = 0; i <= N; i++) {
    const [x, z] = at(-i / N * Math.PI * 2, r), e = 0.12;
    pos.push([x, Y(x, z), z]);
    nor.push([Y(x - e, z) - Y(x + e, z), 2 * e, Y(x, z - e) - Y(x, z + e)]);
    const patch = 0.5 + 0.28 * Math.sin(x * 0.43 + z * 0.21) + 0.22 * Math.sin(z * 0.71 - x * 0.17);
    col.push(mix(lush, dry, Math.max(0, Math.min(1, patch + 0.16 * (rng() - 0.5)))));
  }
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < N; i++) {
    const p = j * (N + 1) + i, q = p + N + 1;
    idx.push(p, q, p + 1, p + 1, q, q + 1);
  }
  b.pushIndexedMesh(BUCKET.MATTE, pos, nor, col, idx);

  // Low kerb of rough dark stones, open at the tomb door, with its footing.
  const total = 118;
  for (let i = 0; i < total; i++) {
    const a0 = i / total * Math.PI * 2, a1 = (i + 1) / total * Math.PI * 2;
    const p = at(a0 + 0.004, 1), q = at(a1 - 0.004, 1);
    if (Math.abs((p[0] + q[0]) / 2 - DX) < 1.75 && p[1] > 0) continue;
    const g = Math.min(ground(...p), ground(...q)), top = Math.max(ground(...p), ground(...q)) + 0.4 + rng() * 0.12;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l, nz = (p[0] - q[0]) / l, o = 0.3 + rng() * 0.1;
    const P = [p[0] + nx * o, p[1] + nz * o], Q = [q[0] + nx * o, q[1] + nz * o], hex = pick(['#57534c', '#66615a', '#4c4a47', '#726b60', '#5e5a55']);
    b.pushQuad(BUCKET.MATTE, [Q[0], g - 1.3, Q[1]], [P[0], g - 1.3, P[1]], [P[0], top, P[1]], [Q[0], top, Q[1]], hex);
    b.pushQuad(BUCKET.MATTE, [Q[0], top, Q[1]], [P[0], top, P[1]], [p[0], top + 0.03, p[1]], [q[0], top + 0.03, q[1]], hex);
    b.pushQuad(BUCKET.MATTE, [P[0], g - 1.3, P[1]], [p[0], g - 1.3, p[1]], [p[0], top + 0.03, p[1]], [P[0], top, P[1]], hex);
    b.pushQuad(BUCKET.MATTE, [q[0], g - 1.3, q[1]], [Q[0], g - 1.3, Q[1]], [Q[0], top, Q[1]], [q[0], top + 0.03, q[1]], hex);
  }

  // Tomb entrance: stacked granite jambs and a long lintel around a dark steel door.
  const gy = ground(DX, DZ);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const w = i % 2 ? 0.78 : 0.62, y = gy - 0.5 + i * 0.52;
    addBox(b, DX + Math.min(s * 0.82, s * (0.82 + w)), DX + Math.max(s * 0.82, s * (0.82 + w)), y, y + 0.505, DZ - 1.9, DZ + 0.34 - 0.05 * (i % 2), pick(['#b3aa9a', '#a49b8b', '#c0b7a6']));
  }
  addBox(b, DX - 1.62, DX + 1.55, gy + 2.1, gy + 2.56, DZ - 1.3, DZ + 0.42, '#bab1a1');
  addBox(b, DX - 0.84, DX + 0.84, gy - 0.5, gy + 2.12, DZ - 0.9, DZ - 0.12, '#33363a');
  addBox(b, DX - 0.7, DX - 0.03, gy + 0.12, gy + 1.98, DZ - 0.12, DZ - 0.07, '#4a4d52');
  addBox(b, DX + 0.03, DX + 0.7, gy + 0.12, gy + 1.98, DZ - 0.12, DZ - 0.07, '#4a4d52');
  addBox(b, DX - 0.86, DX + 0.86, gy - 0.6, gy + 0.09, DZ - 0.1, DZ + 0.6, '#9d9586');
  // White marker stone lying on the grass above the southern kerb.
  addBox(b, -5.1, -3.9, Y(-4.5, 19) - 0.5, Y(-4.5, 19) + 0.4, 18.75, 19.1, '#d9d6cc');

  // Pale paved apron in front, narrowing to the path along the east side.
  const wide = a => { const s = Math.sin(a), c = Math.cos(a); return s > 0 ? 4 + 4.2 * Math.max(0, s) ** 2 : c > 0 ? 4 : 0; };
  const M = 40, from = -1.05, to = 2.45;
  for (let i = 0; i < M; i++) {
    const a0 = from + (to - from) * i / M, a1 = from + (to - from) * (i + 1) / M;
    const ring = a => { const [x, z] = at(a, 1.004), r = Math.hypot(x, z), k = (r + wide(a)) / r; return [[x, z], [x * k, z * k]]; };
    const [p, P] = ring(a0), [q, Q] = ring(a1), v = ([x, z], d = 0.2) => [x, ground(x, z) + d, z];
    b.pushQuad(BUCKET.MATTE, v(p), v(q), v(Q), v(P), i % 5 ? '#c3b19e' : '#b9a794');
    b.pushQuad(BUCKET.MATTE, v(P), v(Q), v(Q, -0.9), v(P, -0.9), '#8d8274');
  }
  // Two square floor plates set into the paving (plain, without their relief).
  for (const [x, z] of [[-6, 25.6], [4.6, 25.4]]) for (const [h, k, hex] of [[1.15, 0.225, '#b6bab8'], [0.72, 0.245, '#b89a5c']]) {
    const v = (dx, dz) => [x + dx, ground(x + dx, z + dz) + k, z + dz];
    b.pushQuad(BUCKET.MATTE, v(-h, h), v(h, h), v(h, -h), v(-h, -h), hex);
  }

  // Pines at the edge of the wood in the north-west and beyond the path in the east.
  const pines = [
    [-22, -26, 1.42, 0.5, 0.3, 4251], [-17, -28.5, 1.5, -0.4, 0.3, 4252], [-25.5, -19, 1.34, 0.3, 0.2, 4253],
    [-26, -11, 1.2, 0.4, -0.2, 4254], [23.5, -21, 1.44, 0.4, 0.2, 4255], [25, -12.5, 1.36, -0.4, 0.2, 4256],
    [24, -3.5, 1.24, -0.4, -0.2, 4257],
  ];
  for (const [x, z, scale, leanX, leanZ, seed] of pines) addKoreanPine(b, { x, z, y: ground(x, z) - 0.3, scale, leanX, leanZ, seed, detail: 'medium' });

  // Low path lights at the edge of the paving (number and place estimated).
  for (const a of [-0.55, 0.05, 0.55, 1.45, 2.0]) {
    const [x, z] = at(a, 1), r = Math.hypot(x, z), k = (r + wide(a) - 0.35) / r, y = ground(x * k, z * k);
    addBox(b, x * k - 0.09, x * k + 0.09, y - 0.4, y + 0.72, z * k - 0.09, z * k + 0.09, '#4b4b49');
    addBox(b, x * k - 0.075, x * k + 0.075, y + 0.72, y + 0.86, z * k - 0.075, z * k + 0.075, PALETTE.glowWarm, BUCKET.GLOW);
    addBox(b, x * k - 0.11, x * k + 0.11, y + 0.86, y + 0.92, z * k - 0.11, z * k + 0.11, '#4b4b49');
  }
  return b;
}

// ============================================================================
// 3. Nonsan Donam Seowon Eungdodang and Grounds (UNESCO Seowon)
// ============================================================================
function buildNonsanDonamseowon(dem) {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.8, metal: 0.0 },
    emissive: [0.80, 0.62, 0.30],
    seed: 4301,
  });
  const rng = mulberry32(4302);
  const pick = list => list[Math.floor(rng() * list.length)];
  const box = (x0, x1, y0, y1, z0, z1, hex) => addBox(b, x0, x1, y0, y1, z0, z1, hex, BUCKET.MATTE);
  const timber = '#80593a', dark = '#5c3f2a', beam = '#8d6442';

  // Sandy yard of the lecture hall; its front faces north, so +z is north here.
  const YX0 = -12.4, YX1 = 10.2, YZ0 = -17, YZ1 = 6.6;
  addTerrainPlinthSkirt(b, {
    x0: YX0, x1: YX1, z0: YZ0, z1: YZ1, topY: 0.0, skirtDepth: 2.4,
    topHex: '#b9a688', sideHex: '#827c72', copingHex: '#a39a8a', batter: 0.2, courses: 2, topSurface: true,
  });

  // Rubble wall with a tiled coping behind the hall and along the east side.
  const wall = (x0, z0, x1, z1) => {
    const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, n = Math.round(l / 0.85);
    const at = (u, y, d) => [x0 + ux * u - uz * d, y, z0 + uz * u + ux * d];
    const quad = (p, q, r, t, hex) => b.pushQuad(BUCKET.MATTE, p, q, r, t, hex);
    for (const d of [0.24, -0.24]) {
      const k = d > 0 ? 1 : -1, span = (u, v, y, h, o, hex) => (k > 0
        ? quad(at(u, y, o), at(v, y, o), at(v, h, o), at(u, h, o), hex)
        : quad(at(v, y, o), at(u, y, o), at(u, h, o), at(v, h, o), hex));
      span(0, l, -1.2, 1.5, d * 0.9, '#7b6a54');
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
        const u = (i + (j % 2) * 0.35) * l / n, v = Math.min(l, u + l / n - 0.05);
        span(u, v, j * 0.36 + 0.02, j * 0.36 + 0.34, d * (1 + rng() * 0.14), pick(['#9c886b', '#8a785f', '#a8957a', '#7f7262', '#94846c']));
      }
      const P = [at(0, 1.5, k * 0.46), at(l, 1.5, k * 0.46), at(l, 1.84, 0), at(0, 1.84, 0)];
      if (k > 0) quad(...P, '#474d54'); else quad(P[1], P[0], P[3], P[2], '#474d54');
      const U = [at(0, 1.48, k * 0.46), at(l, 1.48, k * 0.46), at(l, 1.48, 0), at(0, 1.48, 0)];
      if (k > 0) quad(U[3], U[2], U[1], U[0], '#34383d'); else quad(...U, '#34383d');
    }
    addStrut(b, at(0, 1.86, 0), at(l, 1.86, 0), 0.1, '#33383f', BUCKET.MATTE);
  };
  wall(YX0 + 0.5, YZ0 + 0.5, YX1 - 0.5, YZ0 + 0.5);
  wall(YX0 + 0.5, YZ1 - 0.2, YX0 + 0.5, YZ0 + 0.5);

  // 1) Eungdodang (Treasure No. 1569): five by three bays, open in the middle.
  const ez = -9.2, front = ez + 3.85, back = ez - 3.85;
  const xs = [-6.1, -3.66, -1.22, 1.22, 3.66, 6.1], zs = [back, ez - 1.28, ez + 1.28, front];
  const pod = 0.42, deck = 1.12, head = 4.06;
  // Low stone platform with a broad pressed-earth path leading to its middle.
  box(-9.2, 9.2, -0.4, pod - 0.1, ez - 5.05, ez + 5.05, '#7f776a');
  for (let i = 0; i < 13; i++) box(-9.2 + i * 1.415, -9.2 + (i + 1) * 1.415 - 0.03, pod - 0.1, pod, ez + 4.35, ez + 5.12, pick(['#a89f8f', '#998f80', '#b1a898']));
  box(-9.16, 9.16, pod - 0.1, pod - 0.02, ez - 5.02, ez + 4.35, '#a8977b');
  box(-1.1, 1.1, -0.05, 0.035, ez + 5.12, YZ1 - 0.05, '#7d674d');
  box(-0.9, 0.9, pod - 0.02, pod + 0.36, front + 0.42, front + 0.95, '#9b9282');
  for (const x of [-5.1, 5.1]) box(x - 0.6, x + 0.6, pod - 0.02, pod + 0.3, front + 0.42, front + 0.86, '#a3998a');
  // Columns with tall whitened stone feet.
  for (const x of xs) for (const z of zs) {
    const edge = Math.abs(x) > 6 || z === front || z === back;
    if (!edge) continue;
    addPolyFrustum(b, { cx: x, cz: z, y0: pod - 0.03, y1: 1.22, r0: 0.34, r1: 0.24, sides: 8, hex: '#c9c1b1', altHex: '#b5ac9c' });
    addEntasisPillar(b, x, z, 1.22, head, 0.22, 0.235, 0.19, timber, 8);
  }
  // Raised board floor on low posts.
  box(-6.1, 6.1, deck - 0.2, deck, back, front - 0.1, '#8f6b48');
  box(-6.2, 6.2, deck - 0.3, deck + 0.02, front - 0.1, front + 0.08, dark);
  for (let i = 0; i < 9; i++) box(-6 + i * 1.34, -6 + (i + 1) * 1.34 - 0.03, deck, deck + 0.015, front - 2.5, front - 0.1, i % 2 ? '#94704d' : '#a07a55');
  // Partition with paired lattice doors: two bays on the left, one on the right.
  const inner = ez + 1.28;
  for (const i of [0, 1, 4]) {
    const l = xs[i] + 0.12, r = xs[i + 1] - 0.12, m = (l + r) / 2;
    box(l, r, deck, deck + 0.42, inner - 0.07, inner + 0.07, beam);
    box(l, r, 3.22, 3.4, inner - 0.08, inner + 0.08, dark);
    box(l, r, 3.4, head, inner - 0.05, inner + 0.05, '#cdbd9f');
    for (const [u, v] of [[l, m], [m, r]]) {
      box(u + 0.02, v - 0.02, deck + 0.42, 3.22, inner - 0.04, inner + 0.04, dark);
      b.pushQuad(BUCKET.GLOW, [u + 0.14, deck + 0.9, inner + 0.05], [v - 0.14, deck + 0.9, inner + 0.05], [v - 0.14, 3.1, inner + 0.05], [u + 0.14, 3.1, inner + 0.05], '#cdb78c');
      for (let k = 1; k < 5; k++) { const x = u + 0.14 + (v - u - 0.28) * k / 5; box(x - 0.018, x + 0.018, deck + 0.9, 3.1, inner + 0.05, inner + 0.075, dark); }
      for (let k = 1; k < 4; k++) { const y = deck + 0.9 + 0.36 * k * 1.25; box(u + 0.14, v - 0.14, y - 0.018, y + 0.018, inner + 0.05, inner + 0.078, dark); }
    }
  }
  // Rooms behind the partition: back wall, side walls and the walls to the open hall.
  const panel = (x0, x1, z0, z1) => {
    box(x0, x1, deck, 1.9, z0, z1, beam);
    box(x0 + (x1 - x0 < 0.3 ? 0.02 : 0), x1 - (x1 - x0 < 0.3 ? 0.02 : 0), 1.9, head, z0 + 0.02, z1 - 0.02, '#cdbd9f');
  };
  panel(-6.1, -1.22, back - 0.06, back + 0.06);
  panel(3.66, 6.1, back - 0.06, back + 0.06);
  panel(-6.16, -6.04, back, inner);
  panel(6.04, 6.16, back, inner);
  panel(-1.28, -1.16, back, inner);
  panel(3.6, 3.72, back, inner);
  for (const x of [-1.22, 1.22, 3.66]) for (const z of [inner, ez - 1.28]) addEntasisPillar(b, x, z, deck, head + 0.5, 0.19, 0.2, 0.17, timber, 6);
  // Low rail across the open middle bays at the back.
  box(-1.22, 3.66, deck + 0.3, deck + 0.4, back - 0.05, back + 0.05, dark);

  // Lintels, bracket heads over the columns and carved blocks between them.
  for (const [z, k] of [[front, 1], [back, -1]]) {
    box(-6.7, 6.7, head - 0.42, head - 0.12, z - 0.1, z + 0.1, beam);
    box(-7.9, 7.9, head + 0.5, head + 0.76, z - 0.12, z + 0.12, dark);
    box(-6.1, 6.1, head - 0.12, head + 0.5, z - 0.05, z + 0.05, '#a88a63');
    const arm = (x, w, y0, y1, d0, d1, hex) => box(x - w / 2, x + w / 2, y0, y1, Math.min(z + k * d0, z + k * d1), Math.max(z + k * d0, z + k * d1), hex);
    for (const x of xs) {
      arm(x, 0.56, head - 0.12, head + 0.06, -0.28, 0.32, dark);
      arm(x, 0.2, head + 0.06, head + 0.24, -0.4, 0.62, timber);
      arm(x, 0.86, head + 0.24, head + 0.38, -0.12, 0.14, beam);
      arm(x, 0.2, head + 0.36, head + 0.54, -0.5, 0.92, dark);
    }
    for (let i = 0; i < 5; i++) if (k < 0 || i !== 2) arm((xs[i] + xs[i + 1]) / 2, 0.8, head - 0.04, head + 0.42, 0.04, 0.12, '#8c5236');
    for (let i = -18; i <= 18; i++) {
      const x = i * 8 / 18, y = 4.72 + 0.26 * (x / 8.2) ** 2;
      addStrut(b, [x, y + 0.42, z + k * 0.1], [x, y - 0.02, z + k * 1.95], 0.07, '#8b613e', BUCKET.MATTE);
    }
  }
  for (const x of [-6.1, 6.1]) {
    box(x - 0.1, x + 0.1, head - 0.42, head - 0.12, back, front, beam);
    // Gable: beam, short posts and plaster up to the rafters.
    box(x - 0.13, x + 0.13, head + 0.5, head + 0.8, back, front, dark);
    const y = z => 8.1 - 3.15 * Math.abs(z - ez) / 3.95, s = Math.sign(x), P = [[x, 4.8, front], [x, 4.8, back], [x, y(ez), ez]];
    b.pushTri(BUCKET.MATTE, ...(s > 0 ? P : [P[1], P[0], P[2]]), '#c4b596');
    for (const dz of [-1.28, 0, 1.28]) box(x - 0.1 + s * 0.05, x + 0.1 + s * 0.05, 4.8, y(ez + dz) - 0.1, ez + dz - 0.12, ez + dz + 0.12, timber);
  }
  // Wide gabled roof.
  addMatbaeRoof(b, {
    cx: 0, cz: ez, ridgeHalf: 8.25, slopeHalf: 5.95, eaveH: 4.72, ridgeH: 8.1, topH: 8.62,
    axis: 'x', ridgeLift: 0.16, eaveLift: 0.28, rSegs: 8, sSegs: 5,
    tileHexA: '#434b55', tileHexB: '#464e58', gableHex: '#6d4a30', addGlow: false, addJapsang: false,
  });
  box(-7.9, 7.9, 7.9, 8.56, ez - 0.14, ez + 0.14, '#3a4149');
  // The small side roofs on their own posts, the mark of this building.
  for (const s of [-1, 1]) {
    const x0 = s * 6.2, x1 = s * 8.75, y0 = 4.42, y1 = 3.78;
    for (let j = 0; j < 20; j++) {
      const z = ez - 4.4 + j * 0.44, c = [[x0, y0, z], [x1, y1, z], [x1, y1, z + 0.44], [x0, y0, z + 0.44]], u = c.map(([x, y, q]) => [x, y - 0.12, q]);
      b.pushQuad(BUCKET.MATTE, ...(s > 0 ? [c[3], c[2], c[1], c[0]] : c), j % 2 ? '#434b54' : '#4d565f');
      b.pushQuad(BUCKET.MATTE, ...(s > 0 ? u : [u[3], u[2], u[1], u[0]]), '#6a482f');
      addStrut(b, [x0, y0 + 0.03, z], [x1, y1 + 0.03, z], 0.05, '#343a42', BUCKET.MATTE);
    }
    box(Math.min(x1, x1 + s * 0.07), Math.max(x1, x1 + s * 0.07), y1 - 0.16, y1 + 0.05, ez - 4.4, ez + 4.4, '#cfc6b4');
    box(s * 7.9 - 0.1, s * 7.9 + 0.1, 3.66, 3.86, ez - 4.3, ez + 4.3, dark);
    for (const dz of [-3.9, 0, 3.9]) {
      addPolyFrustum(b, { cx: s * 7.9, cz: ez + dz, y0: pod - 0.03, y1: 0.95, r0: 0.21, r1: 0.15, sides: 6, hex: '#c9c1b1' });
      addStrut(b, [s * 7.9, 0.9, ez + dz], [s * 7.9, 3.7, ez + dz], 0.12, timber, BUCKET.MATTE);
      if (dz) addStrut(b, [s * 6.2, 1.9, ez + dz * 0.985], [s * 7.75, 3.65, ez + dz * 0.985], 0.09, beam, BUCKET.MATTE);
    }
  }
  tablet(b, 4.57, -4.86, 1);
  for (const x of [-0.9, 0.9]) box(x - 0.05, x + 0.05, 4.86, 5.0, -5.1, -4.9, dark);
  // Verse boards on the front columns, their characters only hinted at.
  for (const x of xs) {
    box(x - 0.16, x + 0.16, 1.5, 3.42, front + 0.2, front + 0.27, '#211d1a');
    for (let k = 0; k < 7; k++) box(x - 0.075 + (k % 2) * 0.02, x + 0.07, 1.62 + k * 0.255, 1.76 + k * 0.255, front + 0.27, front + 0.276, '#d9d1bf');
  }

  // 2) Sanangnu, the two-storey pavilion outside the east gate. Built around
  // (0, 7.4) and turned to its mapped footprint afterwards.
  const first = b.buckets.map(k => k.pos.length);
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

  // Set the pavilion on its mapped footprint: 4 m nearer to the hall
  // than mapped (the file format ends 32.7 m from the origin), and
  // lower on the slope, front to the east (-x here), on a deeper stone base.
  addBox(b, -6.6, 6.6, -1.5, 0.05, sz - 3.3, sz + 3.3, '#a2937a', BUCKET.MATTE);
  b.buckets.forEach((k, n) => {
    for (let i = first[n]; i < k.pos.length; i += 3) {
      const [x, y, z] = k.pos.slice(i, i + 3), [u, v, w] = k.norm.slice(i, i + 3);
      k.pos[i] = -28.9 - (z - sz); k.pos[i + 1] = y + dem.pavilionY; k.pos[i + 2] = 18.3 + x;
      k.norm[i] = -w; k.norm[i + 1] = v; k.norm[i + 2] = u;
    }
  });
  return b;
}

// ============================================================================
// 4. Danyang Dodamsambong Peaks and Samdojeong Pavilion (Scenic Site No. 44)
// ============================================================================
// One jointed limestone mass. Rings follow the waterline outline and close towards a crest line by profile [height share, ring scale].
// crest: [x, z, height] points. The rock is as high as the nearest part of the crest, so a crest can climb to a sheer end.
function addCrag(b, { base, crest, profile, n = 26, moss = 0.4, pale = 1.5, rough = 1, seed = 1 }) {
  const rng = mulberry32(seed), rock = ['#8f8471', '#988c77', '#867b69', '#a19580', '#948872', '#7f7565'], [c0, c1 = c0] = crest;
  const len = base.map((p, i) => { const q = base[(i + 1) % base.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
  const total = len.reduce((a, v) => a + v, 0), dx = c1[0] - c0[0], dz = c1[1] - c0[1], span = dx * dx + dz * dz || 1;
  const cols = Array.from({ length: n }, (_, i) => {
    let d = ((i + (rng() - 0.5) * 0.5 + n) / n % 1) * total, k = 0; while (d > len[k]) d -= len[k++];
    const p = base[k], q = base[(k + 1) % base.length], t = d / len[k], x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
    const u = Math.max(0, Math.min(1, ((x - c0[0]) * dx + (z - c0[1]) * dz) / span));
    // Joints run from the water to the crest, so each column keeps its own offset and its own break in the skyline.
    return { x, z, cx: c0[0] + dx * u, cz: c0[1] + dz * u, h: (c0[2] + (c1[2] - c0[2]) * u) * (1 + (rng() - 0.5) * 0.16 * rough), joint: (rng() < 0.35 ? -0.17 : 0.05) * rough + (rng() - 0.5) * 0.12 };
  });
  const rows = [[-6, 1.08], [0, 1], ...profile].map(([t, s], k, all) => cols.map(c => {
    const deep = k < 2, f = deep ? s : s * (1 + c.joint + (rng() - 0.5) * 0.14 * rough);
    const y = deep ? t : c.h * (t + (k < all.length - 1 ? (rng() - 0.5) * 0.06 : 0));
    return [c.cx + (c.x - c.cx) * f, y, c.cz + (c.z - c.cz) * f];
  }));
  const face = (...q) => {
    const [a, c, d] = q, u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const ny = u[2] * v[0] - u[0] * v[2], l = Math.hypot(u[1] * v[2] - u[2] * v[1], ny, u[0] * v[1] - u[1] * v[0]) || 1;
    const x = (a[0] + d[0]) / 2, y = (a[1] + d[1]) / 2, z = (a[2] + d[2]) / 2, bed = Math.floor((y + (x - z) * 0.5) / 1.7 + rng() * 0.45);
    const patch = 0.5 + 0.28 * Math.sin(x * 0.55 + z * 0.35 + seed) + 0.22 * Math.sin(y * 0.8 - z * 0.6);
    const green = y > pale + 1 && ny / l > 0.3 && patch < moss;
    const hex = green ? ['#7a7546', '#827c4d', '#726f41'][(bed % 3 + 3) % 3] : y < pale ? ['#a3998a', '#aea493', '#978d7e'][(bed % 3 + 3) % 3] : rock[(bed % 6 + 6) % 6];
    for (let k = 2; k < q.length; k++) b.pushTri(BUCKET.MATTE, a, q[k - 1], q[k], hex);
  };
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if ((i * 7 + k * 3 + seed) % 5 < 2) face(rows[k - 1][i], rows[k][i], rows[k][j], rows[k - 1][j]); else face(rows[k - 1][j], rows[k - 1][i], rows[k][i], rows[k][j]);
  }
  const last = rows[rows.length - 1];
  for (let i = 0; i < n; i++) { const c = cols[i], d = cols[(i + 1) % n], q = last[i], r = last[(i + 1) % n]; face(r, q, [c.cx, Math.max(q[1], c.h), c.cz]); if (c.cx !== d.cx || c.cz !== d.cz) face(r, [c.cx, Math.max(q[1], c.h), c.cz], [d.cx, Math.max(r[1], d.h), d.cz]); }
}

function buildDanyangDodamsambong() {
  const b = createHeritageBuilder({ matteOpts: { rough: 0.88, metal: 0 }, emissive: [0.80, 0.62, 0.30], seed: 4401 });
  // The rocks stand in a row from north to south, as seen from the west bank. y 0 is the river, which the game draws itself.
  // Metres from the pin, +x east, +z south. Waterline outlines follow satellite imagery, heights are estimates.
  const slope = [[0.12, 0.88], [0.27, 0.73], [0.42, 0.58], [0.57, 0.44], [0.72, 0.31], [0.86, 0.19], [0.97, 0.08]];
  const bluff = [[0.14, 0.96], [0.34, 0.9], [0.56, 0.82], [0.76, 0.74], [0.92, 0.6], [1, 0.42]];
  // North rock, low and dark.
  addCrag(b, { base: [[-37, -41], [-34, -50], [-28, -51.5], [-22, -49], [-17.5, -44], [-20, -38.4], [-27, -35.6], [-33, -36.4]], crest: [[-31, -44, 4.6], [-24.4, -43, 8]], n: 24, moss: 0.1, seed: 4413,
    profile: [[0.18, 0.84], [0.4, 0.62], [0.62, 0.4], [0.82, 0.22], [0.96, 0.08]] });
  // Janggunbong: a crest that climbs from the north end to a sharp summit above a sheer south face.
  addCrag(b, { base: [[-21, -14.4], [-14, -20], [2, -19], [14, -13], [18, -7], [15, 0], [9, 2.6], [2, 4], [-6, 4], [-13, 0], [-17, -6]], crest: [[-14, -12.6, 6.4], [3.4, -3.4, 18.6]], n: 50, seed: 4411, moss: 0.42, profile: slope });
  addCrag(b, { base: [[-3.4, -8], [3, -11.4], [9.4, -8], [9.6, -1], [6, 2.2], [0.4, 1.4]], crest: [[0.6, -5.4, 15.2], [4.6, -3.2, 19.2]], n: 18, seed: 4415, moss: 0.4, profile: [[0.3, 0.92], [0.5, 0.82], [0.66, 0.68], [0.8, 0.5], [0.91, 0.31], [0.98, 0.14]] });
  // Lower south shelf that carries Samdojeong.
  addCrag(b, { base: [[-6, 5], [1, -1], [18, -7], [21, 2], [18.6, 13], [9, 21], [0, 19], [-4, 12]], crest: [[6.4, 7.6, 8.3], [11.6, 9.4, 8.3]], n: 36, seed: 4416, moss: 0.5, rough: 0.7, profile: bluff });
  // South rock: a leaning pinnacle, a lower rounded peak on its north side and stepped blocks at the foot.
  addCrag(b, { base: [[-1, 31], [5, 27.5], [12.6, 30], [13.4, 37], [10, 48.6], [5, 48.4], [-0.6, 43]], crest: [[5, 37.4, 16.8], [6, 40, 15.6]], n: 26, seed: 4412, moss: 0.3,
    profile: [[0.1, 0.8], [0.22, 0.56], [0.36, 0.4], [0.5, 0.34], [0.64, 0.29], [0.78, 0.33], [0.9, 0.27], [0.98, 0.14]] });
  addCrag(b, { base: [[-4.6, 37], [-3, 24.4], [6, 23.6], [8, 30], [7, 39], [2, 44]], crest: [[0.8, 29.6, 9.6], [2, 33, 12.8]], n: 26, seed: 4417, moss: 0.42, profile: [[0.14, 0.92], [0.32, 0.8], [0.52, 0.66], [0.72, 0.5], [0.88, 0.32], [0.98, 0.14]] });
  addCrag(b, { base: [[2, 40], [10.5, 41], [10.6, 49.4], [4, 50]], crest: [[7, 43, 6.8], [7.6, 46, 4.4]], n: 14, seed: 4418, moss: 0.05, profile: bluff });

  // Samdojeong on the shelf, a small hexagonal pavilion with a stone footing let into the rock.
  addPolyFrustum(b, { cx: 9, cz: 8.6, y0: 6.2, y1: 8.6, r0: 4.1, r1: 3.3, sides: 9, hex: '#8c8068', altHex: '#7d725e' });
  addJeongjaPavilion(b, { x: 9, z: 8.6, y: 8.5, radius: 2.9, sides: 6, ry: Math.PI / 6, podiumH: 0.4, colH: 2.5, roofH: 1.9, openBay: 1, glow: true });
  // Shrubs in the saddle behind the pavilion and on the ledges.
  const bushes = [[7, 4.4, 9.2, 1.7, 1.5], [10.6, 3.6, 8.6, 1.9, 1.7], [4.6, 5.4, 8, 1.5, 1.2], [13.4, 5.6, 7.4, 1.6, 1.1], [4.8, 11, 7.2, 1.3, 0.9], [12.6, 12, 7, 1.4, 0.8],
    [7.4, 0.9, 10.6, 1.4, 1.6], [6, 38.6, 16.4, 0.8, 0.5], [1.2, 31.4, 11.9, 1.0, 0.5], [-6, -9, 11.6, 0.9, 0.5]];
  bushes.forEach(([x, z, y, r, ry], i) => addBlob(b, { x, y, z, rx: r, ry, rz: r * 0.9, shadeHex: '#34491f', midHex: '#4d6a2c', sunHex: '#6f8a3c', jit: 0.2, sub: 1, flattenBottom: 0.6, seed: 4440 + i }));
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
    yOff: 0,
    r: 74,
    exclusionRadius: 32,
    treeClearR: 34,
    groundOffset: [26, 12, 1.25],
    build: buildBuyeoGungnamji,
    makeColl: () => [
      ...[-3.75, -1.25, 1.25, 3.75].flatMap(x => [-2.7, 0, 2.7].filter(z => z || Math.abs(x) > 2).map(z => [x - 0.2, x + 0.2, z - 0.2, z + 0.2, 5.1])),
      [-4.5, -1.3, 3.3, 3.4, 3.1], [1.3, 4.5, 3.3, 3.4, 3.1], [-4.5, 4.5, -3.4, -3.3, 3.1], [-4.5, -4.4, -3.4, 3.4, 3.1], [4.4, 4.5, -3.4, 3.4, 3.1],
      [-1.5, -1.33, 10.2, 70.5, 3.2], [1.33, 1.5, 10.2, 70.5, 3.2],
    ],
    plat: [
      { pts: Array.from({ length: 16 }, (_, i) => [+(10.9 * Math.cos(i * Math.PI / 8)).toFixed(2), +(10.9 * Math.sin(i * Math.PI / 8)).toFixed(2)]), h: 1.98 },
      { pts: [[-4.5, -3.5], [4.5, -3.5], [4.5, 3.5], [-4.5, 3.5]], h: 2.35 },
      { pts: [[-1.35, 3.5], [1.35, 3.5], [1.35, 70.5], [-1.35, 70.5]], h: 2.33 },
      ...[0, 1, 2].map(k => ({ pts: [[-1.6, 70.5 + k], [1.6, 70.5 + k], [1.6, 71.5 + k], [-1.6, 71.5 + k]], h: +(2.15 - 0.2 * k).toFixed(2) })),
    ],
    notes: 'Original geometry of Poryongjeong and its bridge in Gungnamji pond, Buyeo, generated by scripts/gen-chungcheong-heritage-parks.mjs. Pin on the mapped pavilion outline of about 11.5 by 9 m, OpenStreetMap contributors (ODbL). Islet about 22 m across and bridge about 60 m long compared with satellite imagery, which lies about 7 m east and 6 m south of the map here. Fronts compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=87a8fbad-70cb-4ce2-9a7c-a37578204fd3), which confirm three bays, the hip-and-gable roof, red columns and railings, the round stone-edged islet and the bridge posts with green caps and panels. Heights, column spacing, bay depth, railing spacing, islet height above water and lighting are estimated. The name board has no lettering (est, approxFacade, approxDims).',
  },
  {
    id: 'gongju-muryeong-royal-tombs',
    prefix: 'muryeong',
    name: '공주 무령왕릉과 왕릉원 공원',
    enName: 'Gongju Royal Tomb of King Muryeong and Tombs Park',
    gu: '충남 공주시',
    enGu: 'Gongju, Chungnam',
    // The three southern mounds, about 120 m north-north-east of the first pin.
    lat: 36.463142,
    lon: 127.1144475,
    halfX: 21,
    halfZ: 22,
    yOff: 0,
    build: buildGongjuMuryeong,
    makeColl: () => [
      [-13.6, 12.4, -15.5, 17, 7.5],
      [-9.5, 5.5, 17, 20.6, 0.5],
      [-10, 9, -19.5, -15.5, 6.5],
      [-15.8, -13.6, -11, 11.5, 4],
      [12.4, 14.4, -11, 11.5, 3],
    ],
    notes: 'Original procedural GLB of the southern mound group of the royal tombs in Gongju (King Muryeong, No. 5 and No. 6), generated by scripts/gen-chungcheong-heritage-parks.mjs. Position, outline of the grass body, the paved apron and the path were compared with satellite imagery. The front was compared with a public photograph on korean.visitkorea.or.kr, which shows one continuous grass rise with two summits, a low kerb of dark rough stones, a granite framed steel door at the right corner, pale paving and pines behind. The triangular arrangement (Muryeong north, No. 6 to its south, No. 5 east of No. 6) follows encykorea.aks.ac.kr/Article/E0004482. Mound heights, stone sizes, ground slope between samples, trees and path lights are estimated (est, approxFacade, approxDims). The relief on the floor plates is left out.',
  },
  {
    id: 'nonsan-donamseowon',
    prefix: 'donam',
    name: '논산 돈암서원 응도당과 정원',
    enName: 'Nonsan Donamseowon Eungdodang and Garden',
    gu: '충남 논산시',
    enGu: 'Nonsan, Chungnam',
    // Eungdodang on its mapped outline at the south-east corner, front to the north.
    lat: 36.208927,
    lon: 127.180888,
    halfX: 13,
    halfZ: 14,
    yOff: 0.025,
    ry: -3.0324,
    exclusionOutline: [[14.72, 15.89], [-8.64, 18.45], [-11.29, -5.7], [11.87, -8.24], [24.73, -12.97], [27.12, -13.23], [25.35, -29.34], [34.5, -30.34], [36.26, -14.24], [25.86, -11.89]],
    build: buildNonsanDonamseowon,
    makeColl: topH => [
      [-6.4, 6.4, -13.3, -5.1, topH],
      [-8.1, -7.7, -13.2, -5.2, 4],
      [7.7, 8.1, -13.2, -5.2, 4],
      [-12.3, -11.5, -16.6, 6.4, 2],
      [-11.5, 9.7, -16.9, -16.1, 2],
      [-31.1, -26.8, 12.8, 16.1, 5],
      [-31.1, -26.8, 20.5, 23.8, 5],
    ],
    notes: 'Original procedural GLB of Eungdodang (Treasure No. 1569) and the Sanangnu pavilion of Donamseowon, a UNESCO Seowon in Nonsan, generated by scripts/gen-chungcheong-heritage-parks.mjs. Both stand on their own building outlines from OpenStreetMap contributors, compared with satellite imagery (the picture is offset by about 8 m from the map there): Eungdodang south of the yard with its front to the north, Sanangnu outside the east gate with its front to the east, about 4 m nearer to the hall than mapped. The front of Eungdodang was compared with a public photograph on korean.visitkorea.or.kr: low platform, columns with tall whitened feet, open middle bays, recessed doors, verse boards, name board, wide gabled roof and the small side roofs on their own posts. Five by three bays, gabled roof and side roofs follow encykorea.aks.ac.kr/Article/E0069098. Heights, bay widths, rooms, bracket shapes, walls and the whole Sanangnu elevation are estimated (est, approxFacade, approxDims). The shrine with its patterned wall and the other halls are not part of this model.',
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
    yOff: -0.2,
    r: 60,
    exclusionRadius: 58,
    treeClearR: 60,
    build: buildDanyangDodamsambong,
    makeColl: topH => [
      [-34, -20.5, -48.5, -38, 5], [-29, -21.5, -46, -40, 7.5],
      [-15.5, 17, -14.5, 2.5, 6], [-10, 11, -13, 1.5, 11], [-1.5, 8, -8, 0.5, topH],
      [-1.8, 17.5, 1.5, 17, 7.4],
      [-2.4, 11, 26, 46, 6], [-1, 4.5, 28, 35, 11.5], [3, 8.2, 36, 42, 16], [5, 10, 42, 48.5, 4.8],
    ],
    notes: 'Original geometry of Dodamsambong and Samdojeong, Danyang, generated by scripts/gen-chungcheong-heritage-parks.mjs. Three limestone rocks in a north to south row in the Namhan River. Positions and waterline outlines compared with satellite imagery. Shapes compared with public photographs (https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=c66986d4-6ac0-4200-8d8e-91888d18c24a), which confirm the slanting middle rock with a sheer south side, the pavilion on its lower south shelf, the pinnacle with a lower second peak in the south and the low rock in the north. The hexagonal plan of the pavilion follows https://encykorea.aks.ac.kr/Article/E0068786. All heights, the pavilion size, its exact place, rock joints and shrubs are estimated (est, approxFacade, approxDims).',
  },
];

async function main() {
  const batchLandmarks = [];
  const summary = [];

  // Ids as arguments rebuild only those places and keep the other batch entries.
  const only = process.argv.slice(2);
  const batchFile = path.join(REPO_ROOT, 'scripts/regional-landmarks/batches/chungcheong-heritage-parks.json');
  const kept = only.length ? JSON.parse(fs.readFileSync(batchFile, 'utf8')).landmarks : [];
  for (const t of TARGETS) {
    if (only.length && !only.includes(t.id)) {
      batchLandmarks.push(kept.find(l => l.hero.id === t.id));
      continue;
    }
    const dem = sampleSiteDem(t.lat, t.lon, t.halfX, t.halfZ);
    if (t.id === 'nonsan-donamseowon') {
      // The terrace of the yard is levelled at this grid point; the pavilion stands on the slope below.
      const [level, low] = sampleDemPoints([[17870, 150600], [17934, 150601]], DEM_CACHE);
      dem.demY = level;
      dem.pavilionY = +(low - level).toFixed(2);
    }
    const builder = t.build(dem);
    const glbRel = `models/heroes/${t.id}.glb`;
    const outPath = path.join(REPO_ROOT, 'public', glbRel);
    const stat = await exportHeritageGlb(builder, { prefix: t.prefix, outPath, millimetres: t.id === 'nonsan-donamseowon' });
    if (t.id === 'nonsan-donamseowon') stat.bytes = markHeritageGlb(t.id, outPath);

    const heroH = +stat.maxY.toFixed(2);
    const halfDiag = Math.hypot(stat.spanX, stat.spanZ) / 2;
    const metaR = t.r ?? Math.ceil(halfDiag) + 1;
    const exclusionRadius = t.exclusionRadius ?? Math.ceil(halfDiag) + 2;
    const treeClearR = t.treeClearR ?? Math.ceil(halfDiag) + 4;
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
        ...(t.exclusionOutline ? { exclusionOutline: t.exclusionOutline } : {}),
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
        ry: t.ry || 0,
        coll,
        yOff: t.yOff,
        ...(t.plat ? { plat: t.plat } : {}),
        ...(t.groundOffset ? { groundOffset: t.groundOffset } : {}),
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
