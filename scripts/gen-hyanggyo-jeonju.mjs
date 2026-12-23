// Jeonju Hyanggyo, moved to this site in 1603. Shrine in front, lecture hall
// behind: Manhwaru gate pavilion, inner gate, Daeseongjeon (3 by 3 bays, gabled,
// two-tier base and broad front terrace) between the long side shrines, then
// Myeongnyundang (5 by 3 bays, eyebrow roofs over both end bays) and two
// dormitories. Positions and outlines follow the OpenStreetMap footprints;
// heights, joinery and colours are estimated. Buildings step up with the ground.
import { BOTH, GLOW, HUE, addBox, addQuad, addStrut, bar, column, finishModel, jitter, paintedBeam, panel, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { addGinkgoTree } from './lib/heritage-park-kit.mjs';

const b = startModel(1603), id = 'hyanggyo-jeonju';
const wood = 0x7a4a35, dark = 0x4c3428, door = 0x7b3c2d, green = 0x4a6d5c, plaster = 0xd6cdb9, stone = 0x9a9387;

// Ground level in the model, from public elevation tiles (48 m = y 1.5).
const GX = [-32, -24, -16, -8, 0, 8, 16, 24, 32], GZ = [-64, -56, -48, -40, -32, -24, -16, -8, 0, 8, 16, 24, 32, 40, 48, 56, 64];
const DEM = `56.2 55.21 54.26 53.33 52.95 52.89 52.78 52.83 53.25 55.61 54.62 53.8 53.18 52.7 52.43 52.1 51.95 52.28
54.8 53.95 53.36 52.85 52.35 51.88 51.41 51.13 51.38 53.83 53.27 52.8 52.31 51.82 51.32 50.83 50.51 50.6
52.85 52.41 52.06 51.69 51.27 50.77 50.28 49.94 49.9 51.74 51.39 51.29 51.15 50.72 50.23 49.73 49.4 49.34
50.49 50.36 50.47 50.58 50.32 49.91 49.45 49.11 49.05 49.31 49.39 49.75 50.04 50.03 49.83 49.39 49.06 49
48.53 48.69 49.13 49.53 49.66 49.57 49.23 48.96 48.85 48.07 48.25 48.68 49.05 49.16 49.12 49.03 48.85 48.51
47.79 48.05 48.36 48.66 48.86 48.89 48.81 48.55 48.16 47.66 47.99 48.12 48.35 48.76 48.71 48.42 48.12 48.01
47.61 47.94 48 48.14 48.46 48.45 48.11 48 48.02 47.71 47.96 48 48.06 48.14 48.08 48 48 48.04
47.9 47.99 48 48 48 48 48 48 48.06 48.06 47.96 47.91 47.85 47.84 47.88 47.95 47.98 48.07
48.13 47.81 47.61 47.34 47.19 47.31 47.6 47.79 47.99`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const i = Math.max(0, Math.min(7, Math.floor((x + 32) / 8))), j = Math.max(0, Math.min(15, Math.floor((z + 64) / 8)));
  const u = Math.max(0, Math.min(1, (x - GX[i]) / 8)), v = Math.max(0, Math.min(1, (z - GZ[j]) / 8)), at = (p, q) => DEM[q * 9 + p];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v - 46.5;
};
const levels = (x0, x1, z0, z1) => { const g = []; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) g.push(ground(x0 + (x1 - x0) * i / 4, z0 + (z1 - z0) * j / 4)); return [Math.min(...g), Math.max(...g)]; };

// Board doors: planks, rails and iron rings.
function boardDoors(f, u0, u1, y0, y1, leaves = 2, hex = door, n = 3) {
  const w = (u1 - u0) / leaves;
  panel(b, f, u0, u1, y0, y1, .012, shade(hex, .7));
  for (let i = 0; i < leaves; i++) {
    const a = u0 + i * w + .025, s = (w - .05) / n;
    for (let k = 0; k < n; k++) panel(b, f, a + k * s + .008, a + (k + 1) * s - .008, y0 + .03, y1 - .03, .026, jitter(b, hex, .1));
    for (const y of n > 2 ? [.16, .84] : [.5]) panel(b, f, a, a + w - .05, y0 + (y1 - y0) * y - .05, y0 + (y1 - y0) * y + .05, .045, shade(hex, .82));
    if (n > 2) panel(b, f, i % 2 ? a + .06 : a + w - .19, i % 2 ? a + .14 : a + w - .11, y0 + (y1 - y0) * .5 - .1, y0 + (y1 - y0) * .5 + .1, .06, 0x35332f);
  }
}
// Paper leaves behind a light lattice.
function paperDoors(f, u0, u1, y0, y1, solid = .3, leaves = 2) {
  const w = (u1 - u0) / leaves, p = y0 + (y1 - y0) * solid;
  for (let i = 0; i < leaves; i++) {
    const a = u0 + i * w + .015, c = a + w - .03;
    panel(b, f, a, c, y0, y1, .03, wood);
    if (solid) panel(b, f, a + .08, c - .08, y0 + .08, p - .06, .042, shade(wood, 1.25));
    panel(b, f, a + .07, c - .07, p + .02, y1 - .07, .044, HUE.paper, GLOW);
    for (const k of [.33, .67]) panel(b, f, a + (c - a) * k - .014, a + (c - a) * k + .014, p + .02, y1 - .07, .056, dark);
    for (const k of [.2, .4, .6, .8]) panel(b, f, a + .07, c - .07, p + (y1 - p) * k - .014, p + (y1 - p) * k + .014, .058, dark);
  }
}
// Plaster panels between exposed posts and rails.
function plasterWall(f, U, bays, y0, y1, { mid = true, posts = true, skirt = true } = {}) {
  panel(b, f, -U, U, y0, y1, 0, plaster);
  if (skirt) panel(b, f, -U, U, y0, y0 + .7, .02, 0x8b8272);
  if (mid) panel(b, f, -U, U, y0 + (y1 - y0) * .52 - .08, y0 + (y1 - y0) * .52 + .08, .035, wood);
  bar(b, f, -U, U, y1 - .24, y1, 0, .1, wood);
  if (posts) for (let i = 0; i <= bays; i++) panel(b, f, -U + 2 * U * i / bays - .13, -U + 2 * U * i / bays + .13, y0, y1, .05, wood);
}
// Boards hung under the gable (pungpan).
function gableBoards(f, U, y0, y1, d) {
  const n = 7, top = u => y1 - (y1 - y0) * .93 * Math.abs(u) / U;
  for (let i = 0; i < n; i++) {
    const a = -U + 2 * U * i / n + .012, c = -U + 2 * U * (i + 1) / n - .012, lo = y0 - .75;
    addQuad(b, f(a, lo, d), f(c, lo, d), f(c, top(c), d), f(a, top(a), d), jitter(b, 0x6d4434, .13));
    addQuad(b, f(c, lo, d - .05), f(a, lo, d - .05), f(a, top(a), d - .05), f(c, top(c), d - .05), 0x4c3026);
  }
  bar(b, f, -U, U, y0 - .2, y0 - .08, d, d + .05, dark);
}

// Lighter gabled roof for the long side halls: tile rolls, sagging slope,
// ridge and verge tiles. Along x, or along z when turned.
function gableRoof({ cx, cz, X, Z, eave, ridge, turn = false, pitch = 1.22, plain = 0 }) {
  const at = (x, y, z) => turn ? [cx + z, y, cz - x] : [cx + x, y, cz + z], n = Math.round(2 * X / pitch), w = 2 * X / n;
  const rise = x => .22 * (Math.abs(x) / X) ** 3, my = eave + (ridge - eave) * .42;
  for (const s of BOTH) {
    const q = (hex, ...v) => addQuad(b, ...(s > 0 ? v : v.reverse()), hex);
    const row = s === plain ? [[Z, eave], [0, ridge]] : [[Z, eave], [Z * .5, my], [0, ridge]], runs = row.length - 1;   // the slope away from the court stays plain
    for (let i = 0; i < n; i++) for (let k = 0; k < runs; k++) {
      const a = -X + i * w, c = a + w, m = a + w / 2, [z0, y0] = row[k], [z1, y1] = row[k + 1];
      q(jitter(b, HUE.tile, .09), at(a, y0 + rise(a), s * z0), at(c, y0 + rise(c), s * z0), at(c, y1 + rise(c), s * z1), at(a, y1 + rise(a), s * z1));
      const hex = jitter(b, HUE.roll, .1), g = .11, e = rise(m), p = (x, u, z, y) => at(x, y + e + u, s * z);
      q(hex, p(m - g, 0, z0, y0), p(m, .13, z0, y0), p(m, .13, z1, y1), p(m - g, 0, z1, y1));
      q(shade(hex, .86), p(m, .13, z0, y0), p(m + g, 0, z0, y0), p(m + g, 0, z1, y1), p(m, .13, z1, y1));
      if (!k) { q(dark, at(a, y0 + rise(a) - .16, s * z0), at(c, y0 + rise(c) - .16, s * z0), at(c, y0 + rise(c), s * z0), at(a, y0 + rise(a), s * z0)); q(HUE.makse, p(m - g, -.03, z0 + .015, y0), p(m + g, -.03, z0 + .015, y0), p(m + g * .5, .13, z0 + .015, y0), p(m - g * .5, .13, z0 + .015, y0)); }
    }
    q(HUE.redDark, at(X, eave - .05, 0), at(-X, eave - .05, 0), at(-X, eave - .16, s * Z), at(X, eave - .16, s * Z));
    for (const e of BOTH) for (let k = 0; k < runs; k++) {
      const [z0, y0] = row[k], [z1, y1] = row[k + 1], h = rise(X), o = e * X, i = e * (X - .3), v = [at(o, y0 + h - .2, s * z0), at(o, y1 + h - .2, s * z1), at(o, y1 + h + .22, s * z1), at(o, y0 + h + .22, s * z0)];
      addQuad(b, ...(s * e > 0 ? v : v.reverse()), HUE.lime);
      q(HUE.ridge, ...(e > 0 ? [at(i, y0 + h + .22, s * z0), at(o, y0 + h + .22, s * z0), at(o, y1 + h + .22, s * z1), at(i, y1 + h + .22, s * z1)] : [at(o, y0 + h + .22, s * z0), at(i, y0 + h + .22, s * z0), at(i, y1 + h + .22, s * z1), at(o, y1 + h + .22, s * z1)]));
    }
    for (let i = 0; i < 6; i++) {
      const a = -X + i * X / 3, c = a + X / 3, t = .16 * s;
      q(HUE.lime, at(a, ridge + rise(a) - .1, t), at(c, ridge + rise(c) - .1, t), at(c, ridge + rise(c) + .16, t), at(a, ridge + rise(a) + .16, t));
      q(HUE.ridge, at(a, ridge + rise(a) + .16, t), at(c, ridge + rise(c) + .16, t), at(c, ridge + rise(c) + .4, 0), at(a, ridge + rise(a) + .4, 0));
    }
  }
}

// Side buildings: long gabled halls. s: -1 west, 1 east; they face the court.
function sideHall({ s, x, z, len, dep, bays, posts, lattice, base = .55 }) {
  const [lo, hi] = levels(x - dep / 2, x + dep / 2, z - len / 2, z + len / 2), F = lo * .3 + hi * .7 + base, H = F + posts;
  const wl = len / 2 - 1.05, wd = dep / 2 - 1.05, side = s < 0 ? 'right' : 'left', back = s < 0 ? 'left' : 'right';
  stoneBase(b, x - wd - .55, x + wd + .55, Math.max(0, lo - .7), F, z - wl - .5, z + wl + .5, { course: .55, block: 3.2, hex: stone });
  const f = wallFrame(side, wd, x, z), g = wallFrame(back, wd, x, z), w = 2 * wl / bays;
  plasterWall(g, wl, bays, F, H, {});
  for (const k of ['front', 'back']) plasterWall(wallFrame(k, wl, x, z), wd, 2, F, H, {});
  panel(b, f, -wl, wl, F, H, 0, plaster);
  for (let i = 0; i < bays; i++) {
    const a = -wl + i * w + .22, c = -wl + (i + 1) * w - .22;
    bar(b, f, a - .1, c + .1, F, F + .2, 0, .1, wood);
    if (lattice ? i % 3 !== 1 : true) lattice ? paperDoors(f, a, c, F + .2, H - .5) : boardDoors(f, a + .12, c - .12, F + .2, H - .55, 2, door, 2);
    else { panel(b, f, a, c, F + .2, F + .9, .03, 0x8b8272); paperDoors(f, a + .35, c - .35, F + 1, H - .7, 0); }
  }
  bar(b, f, -wl - .1, wl + .1, H - .36, H, 0, .2, wood);
  for (let i = 0; i <= bays; i++) { const p = f(-wl + i * w, 0, .03); addBox(b, p[0] - .14, p[0] + .14, F, H, p[2] - .14, p[2] + .14, wood, 0, { top: false }); }
  const X = len / 2, Z = dep / 2;
  gableRoof({ plain: s, turn: true, cx: x, cz: z, X, Z, eave: H + .06, ridge: H + 2.05 });
  for (const [k, r] of [['front', 1], ['back', -1]]) {
    const e = wallFrame(k, wl, x, z);
    for (const m of BOTH) addQuad(b, ...(m > 0 ? [e(0, H, .02), e(wd, H, .02), e(wd, H + .5, .02), e(0, H + 1.75, .02)] : [e(-wd, H, .02), e(0, H, .02), e(0, H + 1.75, .02), e(-wd, H + .5, .02)]), shade(plaster, .95));
  }
  return { F, H };
}
sideHall({ s: -1, x: -24.4, z: 14, len: 29, dep: 7.2, bays: 10, posts: 2.75 });
sideHall({ s: 1, x: 24.4, z: 14, len: 29, dep: 7.2, bays: 10, posts: 2.75 });
sideHall({ s: -1, x: -22.6, z: -36, len: 15.5, dep: 6.8, bays: 6, posts: 2.6, lattice: true });
sideHall({ s: 1, x: 25.2, z: -33, len: 15.5, dep: 6.6, bays: 6, posts: 2.6, lattice: true });

// Daeseongjeon.
{
  const z = -11, [lo, hi] = levels(-7.5, 7.5, -17, 0), T = hi + .35, F = T + .75, H = F + 3.55, X = 5.2, Z = 4.2;
  stoneBase(b, -9.4, 9.4, Math.max(0, lo - .8), T, z - Z - 1.9, z + Z + 7.6, { course: .5, block: 1.9, hex: stone });
  stoneBase(b, -X - 1.25, X + 1.25, T - .1, F, z - Z - 1.1, z + Z + 1.3, { course: .38, block: 1.6, hex: 0xa39b8c });
  const edge = z + Z + 7.66, g0 = ground(0, edge + 1);
  for (const u of [-6, 6]) steps(b, { u, w: 1.9, edge, y0: g0, y1: T, n: Math.max(2, Math.round((T - g0) / .24)), base: g0 - .5, tread: .3, cheek: false });
  for (const u of [-3.4, 3.4]) steps(b, { u, w: 1.7, edge: z + Z + 1.36, y0: T, y1: F, n: 3, base: T - .1, tread: .3, cheek: false });
  // The front bay is an open porch behind round columns.
  const inner = z + Z - 2.5, xs = [-X, -1.85, 1.85, X];
  for (const x of xs) { column(b, x, z + Z, F, H, .27, { hex: door, footH: .24, sides: 8 }); }
  for (const s of BOTH) {
    const f = wallFrame(s > 0 ? 'right' : 'left', X, 0, z), k = s > 0 ? 1 : -1;
    const g = (u, y, d) => f(u + k * 1.25, y, d);
    plasterWall(g, 2.95, 2, F, H, {});
    bar(b, f, -Z, Z, H - .3, H, -.05, .16, green);
    addBox(b, s * X - .14, s * X + .14, H - .75, H - .5, inner, z + Z, wood, 0, { bottom: true });
  }
  plasterWall(wallFrame('back', Z, 0, z), X, 3, F, H, {});
  const f = wallFrame('front', inner - z, 0, z);
  panel(b, f, -X, X, F, H, 0, plaster);
  for (let i = 0; i < 3; i++) {
    boardDoors(f, xs[i] + .4, xs[i + 1] - .4, F + .28, H - .75, 2);
    bar(b, f, xs[i] + .2, xs[i + 1] - .2, F, F + .26, 0, .16, wood);
    bar(b, f, xs[i] + .2, xs[i + 1] - .2, H - .75, H - .5, 0, .16, wood);
  }
  for (const x of xs) bar(b, f, x - .19, x + .19, F, H, 0, .12, wood);
  const e = wallFrame('front', Z, 0, z), k = wallFrame('back', Z, 0, z);
  for (const [q, d] of [[e, .2], [k, .12]]) {
    paintedBeam(b, q, X + .15, H - .42, .4, { bays: 3, d, hex: green, motif: [HUE.redDark, 0xb18c4e, 0x3d5c66, HUE.white] });
    bar(b, q, -X - .3, X + .3, H, H + .16, -.1, .26, door);
    if (q === e) for (let i = 0; i <= 6; i++) {
      const u = -X + i * X / 3;
      bar(b, q, u - .1, u + .1, H + .12, H + .36, .1, .85, green);
      bar(b, q, u - .1, u + .1, H + .36, H + .58, .1, .55, door);
      bar(b, q, u - .42, u + .42, H + .36, H + .54, .08, .26, i % 2 ? green : wood);
    }
    panel(b, q, -X, X, H + .1, H + .95, .02, shade(plaster, .85));
  }
  const EA = H + .62, R = H + 3.6;
  tiledRoof(b, { cz: z, X: 7, Z: 5.95, gx: 7, eave: EA, ridge: R, lift: .4, pitch: .9, seg: 3, rollR: .11, ridgeH: .5, ridgeW: .36, rafters: { step: 1.05, r: .09, hex: green, inset: 1.75, flying: false, tip: 0xc9b795 } });
  for (const side of ['left', 'right']) {
    const q = wallFrame(side, 6.7, 0, z);
    gableBoards(q, 4.6, EA + 1, R - .1, .02);
    for (const m of BOTH) { const w = wallFrame(side, X, 0, z); addQuad(b, ...(m > 0 ? [w(0, H, .01), w(Z, H, .01), w(Z, EA + .9, .01), w(0, R - .3, .01)] : [w(-Z, H, .01), w(0, H, .01), w(0, R - .3, .01), w(-Z, EA + .9, .01)]), shade(plaster, .92)); }
  }
  bar(b, e, -1.05, 1.05, H + .1, H + .85, .62, .72, 0x2c2723); panel(b, e, -.93, .93, H + .2, H + .75, .735, 0x4b463c);
  addBox(b, -.5, .5, T, T + .62, z + Z + 4.6, z + Z + 5.3, 0xa8a193);
}

// Myeongnyundang, with a lean-to eyebrow roof over each end bay.
{
  const z = -51, [lo, hi] = levels(-7, 7, -56, -45), F = lo * .3 + hi * .7 + .75, H = F + 3.1, X = 6.35, M = 3.85, Z = 4.3;
  stoneBase(b, -X - .9, X + .9, Math.max(0, lo - .8), F, z - Z - .9, z + Z + 1.1, { course: .5, block: 1.9, hex: stone });
  const g0 = ground(0, z + Z + 2);
  for (const u of [-2.6, 2.6]) steps(b, { u, w: 1.7, edge: z + Z + 1.16, y0: g0, y1: F, n: Math.max(2, Math.round((F - g0) / .25)), base: g0 - .4, tread: .3 });
  const xs = [-X, -M, -1.3, 1.3, M, X], f = wallFrame('front', Z, 0, z);
  panel(b, f, -X, X, F, H, -.02, plaster);
  for (let i = 0; i < 5; i++) {
    bar(b, f, xs[i], xs[i + 1], F, F + .36, 0, .14, wood);
    boardDoors(f, xs[i] + .24, xs[i + 1] - .24, F + .36, H - .5, 2, 0x86543c, 3);
  }
  bar(b, f, -X - .1, X + .1, H - .42, H, 0, .2, wood);
  for (const x of xs) column(b, x, z + Z + .02, F, H, .2, { hex: wood, footH: .2, sides: 6 });
  plasterWall(wallFrame('back', Z, 0, z), X, 5, F, H, {});
  for (const s of BOTH) {
    const side = s > 0 ? 'right' : 'left', q = wallFrame(side, X, 0, z);
    plasterWall(q, Z, 3, F, H - .35, {});
    boardDoors(q, -.95, .95, F + .3, H - .75, 2, 0x86543c);
    // Upper gable wall over the eyebrow roof, with projecting purlin ends.
    const w = wallFrame(side, M + .1, 0, z), top = H + 3.05;
    for (const m of BOTH) addQuad(b, ...(m > 0 ? [w(0, H, 0), w(Z, H, 0), w(Z, H + .75, 0), w(0, top, 0)] : [w(-Z, H, 0), w(0, H, 0), w(0, top, 0), w(-Z, H + .75, 0)]), plaster);
    for (const u of [-Z, -Z / 2, 0, Z / 2, Z]) { const y = H + 2.75 - Math.abs(u) / Z * 2.3; bar(b, w, u - .15, u + .15, y - .15, y + .15, 0, 1.25, wood); }
    for (const u of [-1.9, 0, 1.9]) panel(b, w, u - .09, u + .09, H + .5, H + 2.7 - Math.abs(u) / Z * 2.4, .03, wood);
    panel(b, w, -Z + .6, Z - .6, H + 1.05, H + 1.2, .035, wood);
    const n = 10, y0 = H + .95, y1 = H - .1, d1 = X - M + 1.15, L = Z + 1.15;
    for (let i = 0; i < n; i++) {
      const a = -L + 2 * L * i / n, c = -L + 2 * L * (i + 1) / n, r = .09, u = (a + c) / 2;
      addQuad(b, w(a, y1, d1), w(c, y1, d1), w(c, y0, 0), w(a, y0, 0), jitter(b, HUE.tile, .1));
      const hex = jitter(b, HUE.roll, .1);
      addQuad(b, w(u - r, y1, d1), w(u, y1 + r * 1.2, d1), w(u, y0 + r * 1.2, 0), w(u - r, y0, 0), hex);
      addQuad(b, w(u, y1 + r * 1.2, d1), w(u + r, y1, d1), w(u + r, y0, 0), w(u, y0 + r * 1.2, 0), hex);
    }
    bar(b, w, -L, L, y0 - .02, y0 + .16, 0, .16, HUE.lime);
    addQuad(b, w(L, y1 - .14, d1), w(-L, y1 - .14, d1), w(-L, y0 - .14, 0), w(L, y0 - .14, 0), HUE.redDark);
    bar(b, w, -L, L, y1 - .16, y1 + .01, d1 - .06, d1 + .01, dark);
    for (const k of BOTH) addQuad(b, ...(k > 0 ? [w(L, y1 - .16, d1), w(L, y0 - .16, 0), w(L, y0, 0), w(L, y1, d1)] : [w(-L, y0 - .16, 0), w(-L, y1 - .16, d1), w(-L, y1, d1), w(-L, y0, 0)]), dark);
  }
  tiledRoof(b, { cz: z, X: M + 1.5, Z: 5.75, gx: M + 1.5, eave: H + .12, ridge: H + 3.4, lift: .3, pitch: .92, seg: 2, rollR: .11, ridgeH: .48, ridgeW: .34, rafters: { step: .95, r: .085, hex: wood, inset: 1.5, flying: false, tip: 0xb9a283 } });
}

// Ilwolmun, the inner gate, and the wall that closes the shrine court.
{
  const z = 41, [, hi] = levels(-3.6, 3.6, 39, 43), F = hi + .25, H = F + 3, xs = [-3, -1.1, 1.1, 3];
  stoneBase(b, -3.7, 3.7, .9, F, z - 1.7, z + 1.7, { course: .4, block: 1.6, hex: stone });
  steps(b, { u: 0, w: 6, edge: z + 1.76, y0: ground(0, z + 3), y1: F, n: 1, base: 1, cheek: false });
  for (const x of xs) { for (const d of BOTH) addStrut(b, [x, F, z + d * 1.05], [x, H, z + d * 1.05], .14, door); addBox(b, x - .14, x + .14, F, H + .9, z - .14, z + .14, door); }
  const f = wallFrame('front', 0, 0, z);
  for (let i = 0; i < 3; i++) for (const side of ['front', 'back']) { const q = wallFrame(side, .05, 0, z), a = side === 'front' ? xs[i] : -xs[i + 1], c = side === 'front' ? xs[i + 1] : -xs[i]; boardDoors(q, a + .16, c - .16, F + .15, H - .45, 2); }
  for (const side of ['front', 'back']) { const q = wallFrame(side, 1.05, 0, z); paintedBeam(b, q, 3.2, H - .2, .3, { bays: 3, d: .14, hex: green, motif: [HUE.redDark, 0xb18c4e] }); }
  for (let i = 0; i < 9; i++) addStrut(b, [-2.8 + i * .7, H - .42, z], [-2.8 + i * .7, H + .35, z], .035, door);
  gableRoof({ cx: 0, cz: z, X: 4, Z: 2.35, eave: H + .28, ridge: H + 1.6, pitch: .72 });
}

// Manhwaru: a pavilion standing on tall posts over the outer gate.
{
  const z = 54, X = 4.95, Z = 3.4, G = 1.45, F = G + 3.2, H = F + 2.55, xs = [-X, -1.8, 1.8, X], zs = [-Z, 0, Z];
  stoneBase(b, -X - .9, X + .9, 0, G + .12, z - Z - .9, z + Z + .9, { course: 1.4, block: 4, hex: stone, cap: .12 });
  for (const x of xs) for (const d of zs) { column(b, x, z + d, G + .1, F - .2, .25, { hex: wood, footH: .55, sides: 6 }); if (d || Math.abs(x) > 2) addStrut(b, [x, F, z + d], [x, H, z + d], .19, wood); }
  addBox(b, -X - .55, X + .55, F - .28, F, z - Z - .55, z + Z + .55, 0x81583c, 0, { bottom: true });
  for (const d of zs) addBox(b, -X, X, F - .62, F - .28, z + d - .15, z + d + .15, wood, 0, { bottom: true });
  const mid = wallFrame('front', .05, 0, z), rear = wallFrame('back', .05, 0, z);
  for (let i = 0; i < 3; i++) { boardDoors(mid, xs[i] + .28, xs[i + 1] - .28, G + .3, F - .65, 2); boardDoors(rear, xs[i] + .28, xs[i + 1] - .28, G + .3, F - .65, 2, door, 2); }
  for (const [side, D, U, n] of [['front', Z, X, 3], ['back', Z, X, 3], ['left', X, Z, 2], ['right', X, Z, 2]]) {
    const f = wallFrame(side, D, 0, z), O = .5;
    bar(b, f, -U - O, U + O, F, F + .1, O - .08, O, wood);
    bar(b, f, -U - O, U + O, F + .42, F + .5, O - .07, O - .01, wood);
    panel(b, f, -U - O, U + O, F + .1, F + .42, O - .04, 0x81583c); addQuad(b, f(U + O, F + .1, O - .05), f(-U - O, F + .1, O - .05), f(-U - O, F + .42, O - .05), f(U + O, F + .42, O - .05), 0x6d4934);
    bar(b, f, -U - O - .1, U + O + .1, F + .74, F + .83, O - .06, O + .04, wood);
    for (let i = 0; i <= n * 2; i++) bar(b, f, -U - O + i * (U + O) / n - .04, -U - O + i * (U + O) / n + .04, F, F + .76, O - .05, O + .02, wood);
    paintedBeam(b, f, U + .15, H - .32, .34, { bays: n, d: .16, hex: green, motif: [HUE.redDark, 0xb18c4e, 0x3d5c66] });
    for (let i = 0; i <= n * 2; i++) bar(b, f, -U + i * U / n - .09, -U + i * U / n + .09, H + .02, H + .32, 0, .62, i % 2 ? green : door);
  }
  addBox(b, -X, X, H + .3, H + .36, z - Z, z + Z, 0x6b4a36, 0, { bottom: true });
  const e = wallFrame('front', Z, 0, z);
  bar(b, e, -1.3, 1.3, H - .1, H + .62, .4, .5, 0x2c2723); panel(b, e, -1.18, 1.18, H, H + .52, .515, 0x5a5447);
  tiledRoof(b, { cz: z, X: 6.9, Z: 5.3, eave: H + .32, ridge: H + 2.95, gx: 4.4, zg: 2.4, lift: .55, pitch: 1.1, seg: 3, rollR: .115, ridgeH: .45, ridgeW: .34, gable: 0x6d4434, rafters: { step: 1.15, r: .09, hex: green, inset: 1.6, flying: false, tip: 0xc9b795 } });
}

// Tile-capped stone walls, stepping with the slope.
function wall(x0, z0, x1, z1, h = 1.75, near = false) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 8)), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  for (let i = 0; i < n; i++) {
    const p = [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n], q = [x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * (i + 1) / n];
    const gs = [ground(...p), ground(...q)], top = Math.max(...gs) + h, lo = Math.max(0, Math.min(...gs) - .3), t = .24;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), C = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    for (const s of ax ? ['front', 'back'] : ['left', 'right']) {
      const f = wallFrame(s, t, ...C), stones = near ? 8 : 4, rolls = near ? 6 : 3;
      panel(b, f, -L / 2, L / 2, lo, top, 0, 0xa89c85);
      for (let k = 0; k < stones; k++) {
        const w = 2 * L / stones, j = k % 2, u = -L / 2 + (Math.floor(k / 2) + (j ? .55 : .45)) * w, m = w * (.36 + b.rng() * .1);
        panel(b, f, u - m, u + m, top - h + (j ? h * .5 : .12) + .06, top - h + (j ? h - .2 : h * .5) - .04, .012, jitter(b, 0x8d8375, .14));
      }
      addQuad(b, f(-L / 2, top - .06, .3), f(L / 2, top - .06, .3), f(L / 2, top + .3, -.02), f(-L / 2, top + .3, -.02), jitter(b, HUE.tile, .1));
      for (let k = 0; k < rolls; k++) { const u = -L / 2 + (k + .5) * L / rolls; addQuad(b, f(u - .1, top - .02, .305), f(u + .1, top - .02, .305), f(u + .1, top + .34, -.02), f(u - .1, top + .34, -.02), HUE.roll); }
    }
    for (const s of ax ? ['left', 'right'] : ['front', 'back']) panel(b, wallFrame(s, L / 2, ...C), -t, t, Math.max(lo, top - 1.2), top + .1, 0, 0xa3967e);
    const a = ax ? [L / 2, .11] : [.11, L / 2];
    addBox(b, C[0] - a[0], C[0] + a[0], top + .24, top + .42, C[1] - a[1], C[1] + a[1], HUE.ridge);
  }
}
const W = -29.6, E = 29.6, S = 54, N = -59;
wall(W, S, -5.9, S, 1.75, true); wall(5.9, S, E, S, 1.75, true); wall(W, S, W, N); wall(E, S, E, N); wall(W, N, E, N);
wall(W + .4, 41, -3.9, 41, 1.9, true); wall(3.9, 41, E - .4, 41, 1.9, true);
wall(W + .4, -22, -14.6, -22, 1.6); wall(14.6, -22, E - .4, -22, 1.6); wall(-11.6, -22, 11.6, -22, 1.6);
for (const s of BOTH) {
  // Small side gates between the shrine court and the lecture yard.
  const x = s * 13.1, g = ground(x, -22), H = g + 2.5;
  for (const k of BOTH) addBox(b, x + k * 1.3 - .13, x + k * 1.3 + .13, g - .3, H, -22.14, -21.86, wood);
  for (const side of ['front', 'back']) boardDoors(wallFrame(side, .05, x, -22), -1.15, 1.15, g + .1, H - .25, 2, door, 2);
  for (const side of ['front', 'back']) {
    const f = wallFrame(side, 0, x, -22);
    addQuad(b, f(-1.9, H, .95), f(1.9, H, .95), f(1.9, H + .75, 0), f(-1.9, H + .75, 0), HUE.tile);
    for (let k = 0; k < 7; k++) addQuad(b, f(-1.75 + k * .583 - .08, H + .04, .96), f(-1.75 + k * .583 + .08, H + .04, .96), f(-1.75 + k * .583 + .08, H + .8, 0), f(-1.75 + k * .583 - .08, H + .8, 0), HUE.roll);
    panel(b, f, -1.9, 1.9, H - .12, H, .95, dark); addQuad(b, f(1.9, H - .12, .95), f(-1.9, H - .12, .95), f(-1.9, H - .12, 0), f(1.9, H - .12, 0), dark);
  }
  addBox(b, x - 1.95, x + 1.95, H + .7, H + .95, -22.13, -21.87, HUE.ridge);
  for (const k of BOTH) addBox(b, x + k * 1.86 - .05, x + k * 1.86 + .05, H - .1, H + .5, -22.4, -21.6, wood);
}
// Stone path along the axis, laid on the ground.
for (const [z0, z1, w] of [[43.6, 49.4, 1.5], [1.6, 38.6, 1.5], [-45, -23, 1.2]]) {
  const n = Math.round((z1 - z0) / 2), d = (z1 - z0) / n;
  for (let i = 0; i < n; i++) {
    const a = z0 + i * d + .03, c = a + d - .06, y = z => Math.max(ground(0, z), ground(-w, z), ground(w, z)) + .05;
    for (const s of BOTH) addQuad(b, [s > 0 ? .03 : -w, y(c), c], [s > 0 ? w : -.03, y(c), c], [s > 0 ? w : -.03, y(a), a], [s > 0 ? .03 : -w, y(a), a], jitter(b, stone, .1));
  }
}
// Old ginkgos, for which the school is known. Count and places estimated.
for (const [x, z, k, seed] of [[-12.5, 9.5, 1.5, 11], [13, 11, 1.35, 23], [-13.5, 31, 1.15, 37], [12.5, -34, 1.35, 41]]) addGinkgoTree(b, { x, z, y: ground(x, z) - .05, scale: k, seed, autumn: true, detail: k > 1.3 ? 'medium' : 'low' });
for (const [x, z] of [[-8.2, 2.8], [8.2, 2.8]]) { const y = ground(x, z); addBox(b, x - .3, x + .3, y - .2, y + .9, z - .3, z + .3, 0xa39b8c); addBox(b, x - .2, x + .2, y + .9, y + 1.25, z - .2, z + .2, 0xf0d9a4, GLOW); addBox(b, x - .42, x + .42, y + 1.25, y + 1.42, z - .42, z + .42, 0x8f887c); }
await finishModel(b, id, { quantum: .002 });
