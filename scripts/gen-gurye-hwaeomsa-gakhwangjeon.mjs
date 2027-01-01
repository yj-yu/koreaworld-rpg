// Gakhwangjeon Hall, Hwaeomsa, Gurye (National Treasure). Seven by five bays on
// both storeys, two-step brackets, double eaves and a hipped-gable roof.
// Published plan: lower columns 26.7 x 18.2 m and 4.2 m high, upper columns
// 24.2 x 15.9 m with heads 10.4 m above the floor, stone base 30.9 x 22.5 x 1 m,
// ridge 24 m, gables 12.5 m wide. The paint has almost gone. A visitor photograph
// gives honey brown timber, weathered grey-brown lattice, low window strips right
// above the lower roof with boards over them, a steep tall upper roof, a brown name
// board with pale letters and dark verse boards on the front columns.
import { BOTH, addBox, addStrut, finishModel, jitter, panel, shade, startModel, stoneBase, tiledRoof, addQuad, addTri } from './lib/honam-kit.mjs';
import { beam, board, closeEaves, eaves, leaves, post, sides, skirtRoof, stairs } from './lib/storeyed-hall.mjs';
import { addPolyFrustum } from './lib/heritage-park-kit.mjs';
import { syllable } from './lib/hangul-mesh.mjs';

const b = startModel(702), id = 'gurye-hwaeomsa-gakhwangjeon';
const G = 1.5, F = 2.5;                          // real ground, floor
const wood = 0x7f6246, dark = 0x5f4835, wall = 0xa08a68, soot = 0x7b6349, honey = 0x94703f, paper = 0x948770, lath = 0x5d4c3b;
const bracketHue = { arm: 0x7d6347, tongue: 0x6c5943, tip: 0xa48a64 };
// Two-step bracket cluster with only the faces seen from below and in front.
function cluster(b, f, u, y, h, { arm, tongue, tip }, rich) {
  const v = k => y + h * k;
  for (const [d, lo, hi, w, k] of [[.24, .1, .36, .36, 1], [.42, .42, .55, .42, 1.12], [.74, .7, .83, .5, 1]]) { panel(b, f, u - w, u + w, v(lo), v(hi), d, shade(arm, k)); if (rich && d < .7) addQuad(b, f(u - w, v(lo), d - .16), f(u + w, v(lo), d - .16), f(u + w, v(lo), d), f(u - w, v(lo), d), shade(arm, .8 * k)); }
  for (const [d, lo, hi] of rich ? [[.62, .14, .4], [.98, .4, .68]] : [[.98, .4, .68]]) { const t = .07, m = d - .24, k = v(hi + .1), q = (a, yy, e) => f(u + a, yy, e);
    addQuad(b, q(t, v(lo), m), q(t, v(lo), 0), q(t, v(hi), 0), q(t, v(hi), m), tongue); addQuad(b, q(-t, v(lo), 0), q(-t, v(lo), m), q(-t, v(hi), m), q(-t, v(hi), 0), tongue); addTri(b, q(t, v(lo), m), q(t, v(hi), m), q(0, k, d), tip); addTri(b, q(-t, v(hi), m), q(-t, v(lo), m), q(0, k, d), tip); if (rich) addTri(b, q(-t, v(lo), m), q(t, v(lo), m), q(0, k, d), tip); }
}
// Korean letters from the shared stroke table, rings with six sides.
function letters(b, f, ch, u, y, z, d, hex) {
  const at = (a, q) => f(u + (a - .5) * z, y + q * z, d), t = .065;
  for (const [x0, y0, x1, y1] of syllable(ch).map(k => k[0] === 'o' ? [NaN, ...k.slice(1)] : k).filter(k => k.length === 4)) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), p = dx / L * t, q = dy / L * t;
    addQuad(b, at(x0 - p + q, y0 - q - p), at(x1 + p + q, y1 + q - p), at(x1 + p - q, y1 + q + p), at(x0 - p - q, y0 - q + p), hex);
  }
  for (const k of syllable(ch)) if (k[0] === 'o') {
    const [, a0, b0, a1, b1] = k, P = (i, e) => at((a0 + a1) / 2 + Math.cos(i * Math.PI / 3) * ((a1 - a0) / 2 + e), (b0 + b1) / 2 + Math.sin(i * Math.PI / 3) * ((b1 - b0) / 2 + e));
    for (let i = 0; i < 6; i++) addQuad(b, P(i, -t), P(i, t), P(i + 1, t), P(i + 1, -t), hex);
  }
}
// Verses of the front boards as they are read in Korean, right to left.
// 覺皇殿 on a 24 by 24 grid, simplified strokes [x0, y0, x1, y1], y down.
const HAN = { 殿: [[2, 3, 12, 4.6], [2, 3, 3.6, 21], [2, 8, 12, 9.4], [10.5, 3, 12, 9.4], [6, 10.5, 7.3, 18], [9.5, 10.5, 10.8, 18], [4.5, 13, 12.5, 14.2], [4, 17, 13, 18.4], [5, 19, 6.5, 22], [10, 19, 11.5, 22], [14, 3, 15.4, 10], [14, 3, 20, 4.4], [19, 3, 20.4, 9], [19, 8, 22, 9.4], [14, 12, 21, 13.4], [19.4, 12, 21, 17], [15, 14.5, 16.6, 17], [16.5, 16.5, 19.6, 19], [14, 19, 17, 21.5], [19, 19, 22, 21.5]],
  皇: [[11, 1, 13, 3.5], [6, 3.5, 18, 5], [6, 3.5, 7.5, 11.5], [16.5, 3.5, 18, 11.5], [6, 7, 18, 8.2], [6, 10.3, 18, 11.6], [4, 13.4, 20, 14.8], [5.5, 17, 18.5, 18.3], [2.5, 20.8, 21.5, 22.4], [11.2, 13.4, 12.9, 22]],
  覺: [[3, 1, 4.4, 9], [19.6, 1, 21, 9], [3, 2.5, 7, 3.6], [3, 5.4, 7, 6.4], [17, 2.5, 21, 3.6], [17, 5.4, 21, 6.4], [9, 1.5, 15, 2.6], [9, 4, 15, 5], [9, 6.4, 15, 7.4], [11.2, 1.5, 12.8, 7.4], [1.5, 8.6, 22.5, 10], [1.5, 8.6, 3, 11.6], [21, 8.6, 22.5, 11.6], [7, 11.2, 17, 12.2], [7, 11.2, 8.3, 18.4], [15.7, 11.2, 17, 18.4], [7, 13.6, 17, 14.4], [7, 15.6, 17, 16.4], [7, 17.6, 17, 18.6], [8.5, 18.6, 10, 21], [4, 20.4, 9.6, 22], [13.4, 18.6, 14.8, 22], [13.4, 20.8, 21, 22.2], [19.6, 19, 21, 22]] };
const eave = { hex: 0x6f6150, fly: 0x665747, tip: 0xa99a80, step: 1.05, r: .085 };

// Stone base: panels between posts under a projecting cap, over a foundation course.
addBox(b, -15.2, 15.2, 0, 1.4, -11, 11, 0x7d776c, 0, { top: false });
stoneBase(b, -15.3, 15.3, 1.38, F, -11.1, 11.1, { course: .9, block: 1.55, cap: .2, lip: .14, hex: 0x9d978a });
for (const { name, f } of sides(15.3, 11.1)) {
  if (name === 'front') stairs(b, f, { u: 0, w: 4, y0: G, y1: F, n: 6, tread: .32 });
  if (name === 'back') stairs(b, f, { u: 0, w: 3.2, y0: G, y1: F, n: 6, tread: .32 });
  if (name === 'left') stairs(b, f, { u: 6.9, w: 2.2, y0: G, y1: F, n: 6, tread: .32 });
  if (name === 'right') stairs(b, f, { u: -6.9, w: 2.2, y0: G, y1: F, n: 6, tread: .32 });
}

// Column lines. The end bays shrink on the upper storey, the inner bays line up.
const lines = (U, end, n) => { const m = 2 * (U - end) / (n - 2); return [-U, ...Array.from({ length: n - 1 }, (_, i) => -U + end + i * m), U]; };
const low = { X: 13.35, Z: 9.1, y0: F, y1: 6.7, end: 2.9, r: .34 }, up = { X: 12.1, Z: 7.95, y0: 9.9, y1: 12.9, end: 1.65, r: .31 };

for (const s of [low, up]) {
  const lower = s === low, H = s.y1;
  for (const { name, long, U, f } of sides(s.X, s.Z)) {
    const xs = lines(U, long ? s.end : s.end - (lower ? 0 : -.1), long ? 7 : 5), n = xs.length - 1;
    for (const x of xs.slice(0, n)) {              // each corner belongs to one side
      const [cx, , cz] = f(x, 0, 0);
      if (lower) { addPolyFrustum(b, { cx, cz, y0: F - .02, y1: F + .2, r0: s.r * 1.9, r1: s.r * 1.6, sides: 4, hex: 0xa39b8d }); post(b, cx, cz, F + .2, H, s.r * 1.04, jitter(b, wood, .1), 6); }
      else post(b, cx, cz, s.y0 - .1, H, s.r, jitter(b, wood, .1), 6);
    }
    // Head beam, lintel plate and bracket zone with plaster between clusters.
    beam(b, f, -U, U, H - .46, H, -.1, .15, wood);
    beam(b, f, -U - .34, U + .34, H, H + .23, -.1, .3, dark, true);
    panel(b, f, -U, U, H + .23, H + (lower ? 2.27 : 1.82), .02, soot);
    const sets = [];
    for (let i = 0; i <= n; i++) {
      sets.push(xs[i]);
      const between = i === n ? 0 : i === 0 || i === n - 1 ? (lower ? 1 : 0) : 2;
      for (let k = 1; k <= between; k++) sets.push(xs[i] + (xs[i + 1] - xs[i]) * k / (between + 1));
    }
    for (const u of sets) cluster(b, f, u, H + .23, 1.12, bracketHue, name === 'front');
    beam(b, f, -U - .8, U + .8, H + 1.16, H + 1.38, .54, .76, wood);
    // Openings: doors all along the front, latticed light windows upstairs.
    for (let i = 0; i < n; i++) {
      const a = xs[i] + s.r - .04, c = xs[i + 1] - s.r + .04, endBay = i === 0 || i === n - 1, mid = i === (n - 1) / 2;
      if (!lower) {
        // Low lattice strip right above the lower roof, boards and rails over it.
        const w0 = s.y0 + .22, w1 = s.y0 + 1.42; panel(b, f, a, c, s.y0 - .1, w0, 0, dark); beam(b, f, a, c, w1, w1 + .16, 0, .1, wood, true); panel(b, f, a, c, w1 + .16, H - .4, 0, jitter(b, honey, .08)); if (name === 'front') panel(b, f, a, c, w1 + .5, w1 + .62, .05, wood);
        leaves(b, f, a, c, w0, w1, { n: endBay || name !== 'front' ? 1 : 3, solid: 0, grid: true, frame: dark, lath, paper, lit: name === 'front' && !endBay && i % 2 === 1, bars: name === 'front' && !endBay ? 5 : 3, cell: name === 'front' ? .3 : .4 });
        continue;
      }
      const door = name === 'front' || (name === 'back' ? mid : i === (name === 'left' ? n - 1 : 0));
      if (door) {
        leaves(b, f, a + .06, c - .06, F + .2, 5.35, { n: endBay && long ? 2 : long ? 4 : 2, solid: .27, frame: wood, lath, paper, lit: name === 'front' && i % 2 === 1, bars: name === 'front' ? 5 : 3 });
        beam(b, f, a, c, F, F + .2, -.05, .14, dark, true);
        beam(b, f, a, c, 5.35, 5.52, -.05, .12, dark, true);
        panel(b, f, a, c, 5.52, H - .46, 0, jitter(b, honey, .08)); panel(b, f, a, c, 5.86, 5.98, .04, wood);
      } else {
        // Plastered wall framed in timber, with a small latticed window.
        panel(b, f, a, c, F, H - .4, -.02, jitter(b, wall, .05));
        for (const y of [F, F + 1.15, 5.35]) panel(b, f, a, c, y, y + .19, .05, wood);
        const m = (a + c) / 2, w = (c - a) * .27;
        leaves(b, f, m - w, m + w, F + 1.34, 5.35, { n: 2, solid: 0, frame: wood, lath, paper, bars: 3 });
      }
    }
    if (lower && name === 'front') for (const [k, x] of xs.entries()) {
      beam(b, f, x - .19, x + .19, F + .75, F + 3.55, s.r - .02, s.r + .05, 0x2f2a26);
      panel(b, f, x - .14, x + .14, F + .85, F + 3.45, s.r + .056, 0x2f2a26); // the real verses are in Chinese characters, so the boards stay blank
    }
    if (!lower && name === 'front') { const y0 = H - .5, y1 = H + 1.33, P = (u, y, d) => f(u, y, .5 + (y - y0) / (y1 - y0) * .42 + d); board(b, f, 0, 4, y0, y1, .5, { field: 0x4a3828, rim: 0x6c5a47, lean: .42 }); ['殿', '皇', '覺'].forEach((c, i) => { const q = 1.2 / 24, x0 = (i - 1) * 1.2 - .6, t = y1 - .3; for (const [p, r, m, n] of HAN[c]) panel(b, P, x0 + p * q, x0 + m * q, t - n * q, t - r * q, .09, 0xb7a27a); }); }
  }
}

skirtRoof(b, { Xi: up.X, Zi: up.Z, run: 3.95, top: 9.85, eave: 7.62, lift: .5, pitch: 1.36, seg: 1, inset: 1.95, wallAt: 2.7, soffit: 0x5b4738, rafters: { ...eave, step: 1.9, flat: true } });
const X = 14.75, Z = 10.6, roof = tiledRoof(b, { X, Z, eave: 13.8, ridge: 21.2, gx: 12, zg: 6.25, lift: .62, sag: .3, pitch: 1.46, seg: 2, tile: 0x6a6c6c, roll: 0x858580, ridgeH: .75, ridgeW: .48, rollR: .12, gable: 0x6d5444 });
for (const { f, U, long } of sides(X, Z)) {
  const at = (u, k, y) => f(u, (long ? roof.high(u, Z - k) : roof.high(X - k, u)) + y, -k);
  eaves(b, at, U, { inset: 2.1, ...eave, step: 2.1, flat: true });
  closeEaves(b, at, U, 2.2, 2.65, .16, 0x5b4738);
}
// Hip rafters under the corners of both roofs.
for (const s of BOTH) for (const k of BOTH) {
  addStrut(b, [s * 13.5, 8.05, k * 9.25], [s * 15.85, 7.82, k * 11.7], .13, dark);
  addStrut(b, [s * 12.2, 14.2, k * 8.05], [s * 14.6, 14.12, k * 10.45], .13, dark);
}
await finishModel(b, id, { skirt: { boxes: [[-15.3, 15.3, -11.1, 11.1]], depth: 6, hex: 0x8f887c }, slack: .02 });
