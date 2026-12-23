// Nabawi Church, Iksan (1906 to 1907, brick work of 1916 to 1917). Published
// descriptions give a hanok of five by thirteen bays with a hipped-gable tile
// roof, open galleries along both sides, octagonal lights below the upper
// eaves and a Gothic brick bell tower on the front. All sizes are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { archHole, archOpening, brickWall, corbels } from './lib/brick-heritage-kit.mjs';

const b = startModel(1906), id = 'iksan-nabawi-cathedral';
const RED = 0x87523f, GREY = 0x6b6a69, STONE = 0xa8a195, WOOD = 0x6b4530, LIME = 0xd8d0c0, LEAD = 0x59645f;
const G = 1.5, F = 1.95, W = 6.1, A = 4.7, C = 3.6, Z0 = -17.6, Z1 = 11.6, BAYS = 13, bay = (Z1 - Z0) / BAYS;
const zc = i => Z0 + (i + .5) * bay, mid = (Z0 + Z1) / 2, half = (Z1 - Z0) / 2;

stoneBase(b, -W - .45, W + .45, 0, F, Z0 - .45, Z1 + .35, { course: .5, block: 2, hex: STONE });
addBox(b, -A + .3, A - .3, F, 5.6, Z0 + .3, Z1 - .3, 0x3f3029);
const win = { wall: RED, trim: GREY, rise: .42, seg: 6, band: .17, vert: 1, horiz: 3, sash: 0x6d5644, pane: 0xc4b48c, key: false, proud: .05, depth: .16 };
const wall = (f, u0, u1, centres, { w = .86, h = 1.75, y = 2.75, top = 4.95 } = {}) => {
  // Red brick between grey brick bands.
  brickWall(b, f, u0, u1, F, 2.45, { hex: GREY, row: .5, run: 1.6 });
  brickWall(b, f, u0, u1, 2.45, top, { hex: RED, row: .42, run: 3, holes: centres.map(u => archHole(u, y, w, h)) });
  for (const u of centres) archOpening(b, f, u, y, w, h, { ...win, lite: true });
  bar(b, f, u0, u1, 2.42, 2.5, 0, .04, shade(GREY, 1.15));
};
for (const s of BOTH) {
  const f = wallFrame(s < 0 ? 'left' : 'right', A, 0, mid), dir = s < 0 ? 1 : -1;
  wall(f, -half, half, Array.from({ length: BAYS }, (_, i) => dir * (zc(i) - mid)));
  for (let i = 0; i <= BAYS; i++) {
    const z = Z0 + i * bay, u = dir * (z - mid);
    bar(b, f, u - .13, u + .13, F, 4.95, 0, .1, shade(GREY, .95));
    if (i === BAYS) continue;
    // Gallery post on its stone, tie beam back to the wall.
    if (i) {
      addPolyFrustum(b, { cx: s * W, cz: z, y0: F - .02, y1: F + .24, r0: .27, r1: .2, sides: 6, hex: STONE });
      addBox(b, s * W - .11, s * W + .11, F + .24, 4.6, z - .11, z + .11, WOOD);
    }
    addBox(b, Math.min(s * A, s * W), Math.max(s * A, s * W), 4.38, 4.58, z - .07, z + .07, shade(WOOD, .85), 0, { bottom: true });
  }
  addBox(b, s * W - .1, s * W + .1, 4.4, 4.68, Z0, Z1, WOOD, 0, { bottom: true });
}
wall(wallFrame('back', -Z0), -W, W, [-3.6, -1.8, 1.8, 3.6]);
// Square brick piers close the galleries at the corners.
for (const s of BOTH) for (const z of [Z0, Z1]) addBox(b, s * W - .26, s * W + .26, F, 4.7, z - .26, z + .26, GREY);

// Front: brick wall across the full width, a side door in each aisle.
const front = wallFrame('front', Z1), T = 2.3, tz = Z1 + 4.1, tc = Z1 + 1.8;
for (const s of BOTH) {
  const lo = s < 0 ? -W : T, hi = s < 0 ? -T : W, u = s * 4.2;
  brickWall(b, front, lo, hi, F, 2.45, { hex: GREY, row: .25, holes: [archHole(u, F, 1.35, 2.35)] });
  brickWall(b, front, lo, hi, 2.45, 5, { hex: RED, row: .26, holes: [archHole(u, F, 1.35, 2.35)] });
  archOpening(b, front, u, F, 1.35, 2.35, { ...win, rise: .62, door: 0x4d3426, sill: false, band: .22, depth: .2, seg: 8 });
  for (const v of [s * 2.75, s * 5.85]) bar(b, front, v - .22, v + .22, F, 5, 0, .16, shade(GREY, .95));
  steps(b, { u, w: 1.7, edge: Z1 + .35, y0: G, y1: F, n: 2, hex: STONE, base: .9 });
}
corbels(b, front, -W, W, 4.62, { hex: GREY, step: .42, out: .1, cap: .12 });

// Aisle roof: tile rows on a skirt around the raised nave.
const SX = 7.15, SZ = half + 1.05, eave = 4.72, rim = 6.1, ix = C + .06, iz = half - 2.5;
const skirt = (len, inner, point) => {
  const n = Math.round(2 * len / .64), w = 2 * len / n, at = (u, k) => {   // k: 0 eave, 1 wall
    const lim = len + (inner - len) * k, v = Math.max(-lim, Math.min(lim, u)), up = .4 * Math.max(0, Math.abs(u) / len - .82) / .18;
    return point(v, k, eave + (rim - eave) * (k * .82 + k * k * .18) + up * (1 - k) ** 2);
  };
  for (let i = 0; i < n; i++) {
    const u0 = -len + i * w, u1 = u0 + w, m = (u0 + u1) / 2;
    const stop = Math.min(1, Math.max(.02, (len - Math.abs(m)) / (len - inner)));
    for (let k = 0; k < 2; k++) {
      const p = k / 2, q = (k + 1) / 2;
      addQuad(b, at(u0, p), at(u1, p), at(u1, q), at(u0, q), jitter(b, HUE.tile, .1));
      const lo = stop * p, hi = stop * q, tone = jitter(b, HUE.roll, .1), r = .085;
      const lift = (d, y, t) => { const v = at(m + d, t); return [v[0], v[1] + y, v[2]]; };
      const a = [lift(-r, 0, lo), lift(0, r * 1.15, lo), lift(r, 0, lo)], c = [lift(-r, 0, hi), lift(0, r * 1.15, hi), lift(r, 0, hi)];
      for (let j = 0; j < 2; j++) addQuad(b, a[j], a[j + 1], c[j + 1], c[j], tone);
      if (!k) addTri(b, ...a, HUE.lime);
    }
    const p = at(u0, 0), q = at(u1, 0), low = v => [v[0], v[1] - .15, v[2]];
    addQuad(b, low(p), low(q), q, p, HUE.woodDark);
    addQuad(b, low(at(u0, .5)), low(at(u1, .5)), low(q), low(p), shade(WOOD, .7));
  }
  for (const s of BOTH) for (let k = 0; k < 4; k++) {
    const p = at(s * len, k / 4), q = at(s * len, (k + 1) / 4);
    addStrut(b, [p[0], p[1] + .12, p[2]], [q[0], q[1] + .12, q[2]], .13, k ? HUE.ridge : HUE.lime);
  }
};
const blend = (o, i, k) => o + (i - o) * k;
for (const s of BOTH) {
  skirt(SZ, iz, (u, k, y) => [s * blend(SX, ix, k), y, mid - s * u]);
  skirt(SX, ix, (u, k, y) => [s * u, y, mid + s * blend(SZ, iz, k)]);
}
// Raised nave wall with the octagonal lights.
const octagon = (f, u, y, r) => {
  const ring = (k, d) => Array.from({ length: 8 }, (_, i) => { const a = (i + .5) * Math.PI / 4; return f(u + Math.cos(a) * r * k, y + Math.sin(a) * r * k, d); });
  const p = ring(1, .02), q = ring(1.24, .06), o = ring(1, .06);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    addTri(b, f(u, y, .02), p[i], p[j], 0xc9b98f, GLOW);
    addQuad(b, o[i], q[i], q[j], o[j], WOOD); 
  }
  for (const [x, z] of [[r * .92, .018], [.018, r * .92]]) panel(b, f, u - x, u + x, y - z, y + z, .035, shade(WOOD, .8));
};
addBox(b, -C + .02, C - .02, 5.5, 7.4, mid - iz + .02, mid + iz - .02, LIME);
for (const s of BOTH) {
  const f = wallFrame(s < 0 ? 'left' : 'right', C, 0, mid), g = wallFrame(s < 0 ? 'back' : 'front', iz, 0, mid);
  for (const [fr, len, n] of [[f, iz, 13], [g, C, 4]]) {
    bar(b, fr, -len, len, 7.02, 7.26, 0, .1, WOOD);
    bar(b, fr, -len, len, 6.06, 6.2, 0, .08, WOOD);
    for (let i = 0; i <= n; i++) { const u = -len + 2 * len * i / n; bar(b, fr, u - .08, u + .08, 6.1, 7.1, 0, .07, WOOD); }
    for (let i = 0; i < n * 2; i++) octagon(fr, -len + len * (i + .5) / n, 6.62, .27);
  }
}
tiledRoof(b, { X: iz + 1.15, Z: 4.95, eave: 7.3, ridge: 9.75, gx: iz - 1.1, zg: 2.6, cz: mid, turn: true, lift: .5, sag: .28, pitch: .7, seg: 2, ridgeH: .5, ridgeW: .36, gable: 0x9a8f80, rafters: { step: 1.3, r: .07, hex: WOOD, inset: 1.35, tip: 0xa58c6c, flying: false } });

// A cross stands at each end of the ridge.
const cross = (x, y, z, h, r, hex = 0x4a4c4b) => { addBox(b, x - r, x + r, y, y + h, z - r, z + r, hex); addBox(b, x - h * .3, x + h * .3, y + h * .6, y + h * .6 + 2 * r, z - r, z + r, hex, 0, { bottom: true }); };
cross(0, 10.4, mid - iz + 1.2, 1.1, .05);

// Bell tower: portal, arched window, belfry, octagonal spire with four pinnacles.
const at = side => wallFrame(side, side === 'front' ? tz - tc : side === 'back' ? tc - Z1 : T, 0, tc);
const S1 = 6.3, S2 = 10.1, S3 = 13.9;
stoneBase(b, -T - .45, T + .45, 0, F, Z1 + .2, tz + .4, { course: .5, block: 1.1, hex: STONE });
addBox(b, -T + .35, T - .35, F, S3, Z1 + .2, tz - .4, 0x3a2f2a);
for (const side of ['front', 'left', 'right', 'back']) {
  const f = at(side), D = side === 'front' || side === 'back' ? T : (tz - Z1) / 2, face = side === 'front';
  const big = archHole(0, F, 1.9, 3.5), lamp = archHole(0, 7.05, 1.3, 2.35), bells = BOTH.map(s => archHole(s * .72, 11, .88, 2.1));
  if (side !== 'back') {
    brickWall(b, f, -D, D, F, 2.45, { hex: GREY, row: .25, holes: face ? [big] : [] });
    brickWall(b, f, -D, D, 2.45, S1, { hex: RED, row: .42, run: 1.9, holes: face ? [big] : [archHole(0, 3.1, .8, 2)] });
    if (face) archOpening(b, f, 0, F, 1.9, 3.5, { ...win, rise: .95, seg: 12, band: .3, depth: .34, door: 0x55382a, sill: false, pane: 0xbfa876 });
    else archOpening(b, f, 0, 3.1, .8, 2, win);
    brickWall(b, f, -D, D, S1, S2, { hex: RED, row: .42, run: 1.9, holes: [lamp] });
    archOpening(b, f, 0, 7.05, 1.3, 2.35, { ...win, rise: .65, seg: 8, band: .24, vert: 2, horiz: 4 });
    // Second order of the portal arch.
    if (face) for (let i = 0; i < 12; i++) {
      const p = t => [Math.cos(Math.PI * (1 - t / 12)), Math.sin(Math.PI * (1 - t / 12))], v = (q, r, d) => f(q[0] * r, F + 2.55 + q[1] * r, d), m = p(i), n = p(i + 1);
      const tone = jitter(b, i % 2 ? RED : GREY, .06);
      addQuad(b, v(m, 1.27, .16), v(m, 1.52, .16), v(n, 1.52, .16), v(n, 1.27, .16), tone); addQuad(b, v(m, 1.52, 0), v(n, 1.52, 0), v(n, 1.52, .16), v(m, 1.52, .16), shade(GREY, .8));
    }
  } else brickWall(b, f, -D, D, 8.6, S2, { hex: RED, row: .28 });
  brickWall(b, f, -D, D, S2, S3, { hex: RED, row: .42, run: 1.9, holes: bells });
  for (const s of BOTH) archOpening(b, f, s * .72, 11, .88, 2.1, { ...win, rise: .44, louvre: true, pane: 0x201d1b, sash: 0x5c5a55 });
  bar(b, f, -.14, .14, 11, 12.7, 0, .1, GREY);
  for (const y of [S1, S2]) { if (side === 'back' && y === S1) continue; corbels(b, f, -D, D, y - .36, { hex: GREY, step: .7, out: .1, cap: .16, capHex: STONE }); }
  corbels(b, f, -D, D, S3 - .5, { hex: GREY, step: .66, out: .2, h: .3, cap: .2, capHex: STONE });
  // Stepped corner buttresses with stone weatherings.
  for (const s of BOTH) for (const [y0, y1, w, d] of [[F, 4.6, .46, .42], [4.6, S1 - .4, .42, .3], [S1 + .1, S2 - .4, .38, .22], [S2 + .1, S3 - .5, .34, .13]]) {
    if (side === 'back' && y0 < S2) continue;
    const u = s * (D - w / 2);
    for (let y = y0, i = 0; y < y1 - .05; y += .8, i++) bar(b, f, u - w / 2, u + w / 2, y, Math.min(y1, y + .8), 0, d, jitter(b, i % 3 === 2 ? GREY : RED, .07));
    addQuad(b, f(u - w / 2, y1, d), f(u + w / 2, y1, d), f(u + w / 2, y1 + .3, 0), f(u - w / 2, y1 + .3, 0), STONE);
  }
}
steps(b, { u: 0, w: 2.6, edge: tz + .4, y0: G, y1: F, n: 2, hex: STONE, base: .9 });
addBox(b, -T - .28, T + .28, S3, S3 + .18, Z1 - .28, tz + .28, STONE, 0, { bottom: true });
const seg = [[S3 + .18, 2.05], [S3 + .75, 1.62], [S3 + 2.6, .92], [S3 + 4.7, .1]];
for (let k = 1; k < seg.length; k++) for (let i = 0; i < 8; i++) {
  const v = (j, [y, r]) => { const a = (j + .5) * Math.PI / 4; return [Math.cos(a) * r, y, tc + Math.sin(a) * r]; };
  addQuad(b, v(i + 1, seg[k - 1]), v(i, seg[k - 1]), v(i, seg[k]), v(i + 1, seg[k]), shade(LEAD, .86 + (i % 3) * .1));
  addStrut(b, v(i, seg[k - 1]), v(i, seg[k]), .045, shade(LEAD, 1.2));
}
for (const s of BOTH) for (const z of [Z1 + .32, tz - .32]) {
  const x = s * (T - .32);
  addBox(b, x - .27, x + .27, S3 + .18, S3 + 1.05, z - .27, z + .27, jitter(b, RED, .05));
  addBox(b, x - .34, x + .34, S3 + 1.05, S3 + 1.17, z - .34, z + .34, STONE, 0, { bottom: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: S3 + 1.17, y1: S3 + 2.35, r0: .4, r1: 0, sides: 4, hex: LEAD });
}
addPolyFrustum(b, { cx: 0, cz: tc, y0: S3 + 4.55, y1: S3 + 4.85, r0: .2, r1: .1, sides: 8, hex: LEAD });
cross(0, S3 + 4.8, tc, 1.35, .055);
paving(b, -2.2, 2.2, tz + 1.2, tz + 3.4, G + .02, { size: .8, hex: 0x97918a });
await finishModel(b, id);
