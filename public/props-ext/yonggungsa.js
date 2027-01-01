// Haedong Yonggungsa, Gijang, Busan (해동용궁사): the way down to the temple on the sea rocks and the shore around it.
//   The halls, the terrace and the arched bridge are the landmark model (busan-haedong-yonggungsa). Here: the twelve zodiac guardians along the
//   approach, the tall road safety pagoda, the dragon gate, the 108 steps with stone lanterns on both sides, the path to the golden Jijang who
//   sits on the sunrise rock, boulders in the surf, strings of lotus lanterns that glow after dark.
//   Places of paths, statues, pagoda and rock: OpenStreetMap (ODbL). The number of steps is the temple's own. Estimates: sizes, faces, dress
//   and colours of the figures, lantern spacing, the gate, every boulder.
import { X, Z, rnd, walk } from './site-kit.js';

const HX = X(129.2230983), HZ = Z(35.188419), P = (dx, dz) => [HX + dx, HZ + dz], LL = (la, lo) => [X(lo), Z(la)];
const ST = 0xa39e93, ST2 = 0x8f8a7f, STD = 0x79756c, GOLD = 0xc99432, GOLD2 = 0xa87820, ROCK = [0x7b6c58, 0x6c604f, 0x85765f, 0x5f564a];
const DOWN = [LL(35.18897, 129.22259), LL(35.18903, 129.22267), LL(35.18908, 129.2228), LL(35.18906, 129.22283), LL(35.18897, 129.22284), LL(35.18897, 129.22296), LL(35.18889, 129.22305), P(1.5, -47), P(7, -41)];
const SHORE = [LL(35.18889, 129.22305), LL(35.18896, 129.22316), LL(35.18904, 129.22318), LL(35.18913, 129.22325), LL(35.18923, 129.22338), LL(35.18934, 129.2234)];
const APPROACH = [LL(35.18922, 129.2221), LL(35.18902, 129.22237), LL(35.18894, 129.22245), LL(35.18897, 129.22259)];
export const JIJANG = LL(35.18937, 129.22347);
const HEADS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'cock', 'dog', 'boar'];
const HEROCLEAR = 34; // metres round the temple that belong to the landmark model

export function lantern(K, s = 1, glow = .9) {
  K.box(0, 0, 0, .62 * s, .2 * s, .62 * s, ST2); K.box(0, .2 * s, 0, .24 * s, .72 * s, .24 * s, ST, { top: .85, skip: 'bt' });
  K.box(0, .92 * s, 0, .5 * s, .13 * s, .5 * s, ST2, { top: 1.12, skip: '' }); K.box(0, 1.05 * s, 0, .34 * s, .34 * s, .34 * s, 0xe9cd96, { g: glow, skip: 'bt' });
  K.box(0, 1.39 * s, 0, .72 * s, .2 * s, .72 * s, ST2, { top: .3, skip: '' }); K.box(0, 1.59 * s, 0, .12 * s, .16 * s, .12 * s, ST, { top: .3 });
}
// a robed guardian about 1.75 m tall on a 0.6 m plinth, +z is the front
function guardian(K, kind, seed) {
  K.box(0, -.4, 0, 1.05, .55, .95, STD); K.box(0, .15, 0, .85, .42, .78, ST);
  K.at(0, .57, 0, 0, () => {
    K.lathe(0, 0, [[.36, 0], [.31, .35], [.27, .8], [.33, 1.12], [.26, 1.36], [.12, 1.45]], ST, { n: 8, sz: .74 });
    for (const s of [-1, 1]) K.tube([[s * .28, 1.28, 0], [s * .4, 1.0, .06], [s * .24, .84, .26], [s * .04, .88, .3]], t => .12 + t * .03, ST2, { n: 4 });
    K.box(0, .5, .22, .16, .52, .06, ST2); K.box(0, .78, .0, .6, .07, .46, STD);
    const tall = kind === 'rabbit' || kind === 'sheep' || kind === 'horse';
    K.ball(0, 1.62, .02, .2, ST, { n: 7, m: 4, sy: 1.05 });
    const long = { rat: .2, ox: .2, tiger: .13, rabbit: .13, dragon: .24, snake: .17, horse: .27, sheep: .18, monkey: .1, cock: .06, dog: .2, boar: .2 }[kind], fat = { ox: .13, boar: .115, tiger: .12, dragon: .12 }[kind] || .09;
    K.tube([[0, 1.6, .1], [0, 1.56, .18 + long * .5], [0, 1.54, .16 + long]], t => fat * (1 - t * .25), ST, { n: 6 }); K.ball(0, 1.54, .16 + long, fat * .76, ST2, { n: 5, m: 2 });
    for (const s of [-1, 1]) {
      const ear = (h, w, out, back = 0) => { K.tri([s * .07, 1.76, back], [s * .17, 1.72, back], [s * (.12 + out), 1.76 + h, back - .02], ST2); K.tri([s * .17, 1.72, back - .04], [s * .07, 1.76, back - .04], [s * (.12 + out), 1.76 + h, back - .02], ST2); };
      if (kind === 'rabbit') K.tube([[s * .07, 1.76, 0], [s * .1, 1.96, -.03], [s * .09, 2.16, -.08]], t => .045 - t * .02, ST, { n: 5 });
      else if (kind === 'ox' || kind === 'dragon') K.tube([[s * .1, 1.76, 0], [s * .24, 1.84, 0], [s * .27, 2.0, .03]], t => .04 - t * .028, STD, { n: 5 });
      else if (kind === 'sheep') K.tube([[s * .1, 1.76, 0], [s * .22, 1.82, -.06], [s * .27, 1.68, .02], [s * .2, 1.6, .1]], t => .05 - t * .03, STD, { n: 5 });
      else if (kind === 'monkey' || kind === 'rat') K.ball(s * .2, 1.66, 0, .08, ST2, { n: 6, m: 3, sz: .45 });
      else if (kind !== 'cock' && kind !== 'snake') ear(tall ? .2 : .15, .1, .03);
      K.ball(s * .085, 1.66, .185, .022, 0x4a463f, { n: 4, m: 2 });
    }
    if (kind === 'cock') { K.tri([0, 1.78, .12], [0, 1.78, -.12], [0, 1.98, 0], ST2); K.tri([0, 1.78, -.12], [0, 1.78, .12], [0, 1.98, 0], ST2); }
  });
}
// tall nine storey pagoda for safe roads on a drum base
function pagoda(K) {
  K.box(0, -1.2, 0, 4.4, 1.6, 4.4, STD); K.box(0, .4, 0, 3.7, .22, 3.7, ST); K.cyl(0, .62, 0, 1.5, .85, ST2, { n: 12 }); K.cyl(0, 1.47, 0, 1.62, .16, ST, { n: 12 });
  let y = 1.63, w = 2.05, h = 1.0;
  for (let i = 0; i < 9; i++) { K.box(0, y, 0, w, h, w, i % 2 ? ST : 0xbdb7ab, { skip: 'bt' }); if (i < 4) for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) K.box(a * w * .502, y + h * .2, b * w * .502, a ? .03 : w * .34, h * .55, b ? .03 : w * .34, STD, { skip: 'bt' }); y += h; K.box(0, y, 0, w * 1.42, .12, w * 1.42, ST2, { top: 1.04, skip: '' }); K.box(0, y + .12, 0, w * 1.45, .24, w * 1.45, ST, { top: .58, skip: 'b' }); y += .34; w *= .9; h *= .84; }
  K.cyl(0, y, 0, .3, .2, ST2, { n: 8 }); K.lathe(0, 0, [[.06, y + .2], [.05, y + 1.4], [.01, y + 1.7]], STD, { n: 5 }); for (let i = 0; i < 5; i++) K.cyl(0, y + .3 + i * .2, 0, .2 - i * .025, .07, ST, { n: 8 });
}
// two stone columns with gilt dragons round them under a small tiled roof, the opening runs along z
function gate(K) {
  const T = 0x34373b;
  for (const s of [-1, 1]) {
    K.box(s * 2.1, -.5, 0, .95, .95, .95, ST2); K.cyl(s * 2.1, .45, 0, .3, 3.0, ST, { n: 10, cap: false });
    const pts = []; for (let i = 0; i <= 22; i++) { const a = i * .62 * s, r = .36; pts.push([s * 2.1 + Math.cos(a) * r, .7 + i * .118, Math.sin(a) * r]); }
    pts.push([s * 1.75, 3.35, .42], [s * 1.55, 3.25, .62]); K.tube(pts, t => t < .12 ? .03 + t : t > .92 ? .13 : .12, GOLD, { n: 6 }); K.ball(s * 1.5, 3.24, .7, .19, GOLD, { n: 7, m: 4, sz: 1.35 });
    for (const e of [-1, 1]) K.tube([[s * 1.55 + e * .08, 3.36, .6], [s * 1.6 + e * .16, 3.58, .4]], .03, GOLD2, { n: 4 });
    K.solid([[s * 2.1 - .5, -.5], [s * 2.1 + .5, -.5], [s * 2.1 + .5, .5], [s * 2.1 - .5, .5]], 3.4);
  }
  K.box(0, 3.4, 0, 5.4, .3, .5, 0x9b4633, { skip: '' }); K.box(0, 3.7, 0, 4.9, .34, .62, 0x3d7a66, { skip: '' }); for (let i = -4; i <= 4; i++) K.box(i * .56, 3.72, .33, .2, .28, .1, i % 2 ? 0xc9a24a : 0x9b4633);
  K.box(0, 2.85, .1, 1.9, .62, .1, 0x1f2224, { skip: '' }); for (let i = 0; i < 5; i++) K.box(-.72 + i * .36, 3.0, .16, .22, .3, .02, GOLD);
  // curved roof: two slopes in rows, ridge
  for (const s of [-1, 1]) { const row = [[0, 5.15], [.5, 4.62], [1.0, 4.28], [1.55, 4.1]]; for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const q = j => -3.3 + j * 1.1, up = j => .3 * Math.abs(j / 3 - 1) ** 3 * (k + 1) / 3, up0 = j => .3 * Math.abs(j / 3 - 1) ** 3 * k / 3, a = [q(i), row[k][1] + up0(i), s * row[k][0]], b = [q(i + 1), row[k][1] + up0(i + 1), s * row[k][0]], c = [q(i + 1), row[k + 1][1] + up(i + 1), s * row[k + 1][0]], d = [q(i), row[k + 1][1] + up(i), s * row[k + 1][0]]; s > 0 ? K.quad(d, c, b, a, T) : K.quad(c, d, a, b, T); } }
  K.box(0, 5.05, 0, 6.5, .24, .26, 0x4a4d50, { skip: '' }); K.box(0, 3.98, 0, 6.2, .1, 2.6, 0x7a4636, { skip: '' });
}
// gilt Jijang, shaven head, seated on a lotus, staff in the right hand, looks out to sea (+z)
function jijang(K) {
  K.cyl(0, -.6, 0, 1.75, 1.0, ST2, { n: 12 }); K.cyl(0, .4, 0, 1.45, .3, ST, { n: 12 });
  for (const [r, y, n, o] of [[1.28, .7, 12, 0], [1.12, .95, 12, .26]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + o; K.ball(Math.cos(a) * r * .86, y + .08, Math.sin(a) * r * .86, .27, GOLD2, { n: 5, m: 3, sy: .8 }); }
  K.at(0, 1.15, 0, 0, () => {
    K.ball(0, .2, .05, 1.0, GOLD, { n: 12, m: 4, sy: .34, sz: .8 }); K.lathe(0, 0, [[.62, .15], [.5, .5], [.52, .95], [.4, 1.3], [.16, 1.45], [.14, 1.55]], GOLD, { n: 12, sz: .72 });
    for (const s of [-1, 1]) { K.tube([[s * .44, 1.18, 0], [s * .62, .8, .12], [s * .46, .5, .42], [s * .12, .5, .52]], t => .15 - t * .05, GOLD, { n: 7 }); K.ball(s * .27, 1.72, 0, .06, GOLD, { n: 5, m: 3, sy: 2 }); }
    K.ball(0, 1.8, .02, .29, GOLD, { n: 12, m: 7, sy: 1.12 }); K.ball(0, 1.72, .31, .05, GOLD2, { n: 5, m: 3 }); for (const s of [-1, 1]) K.box(s * .1, 1.83, .275, .1, .014, .03, 0x4c3410, { skip: '' }); K.box(0, 1.62, .28, .1, .014, .03, 0x4c3410, { skip: '' });
    K.tube([[-.66, .1, .5], [-.62, 2.5, .3]], .025, GOLD2, { n: 5 }); K.tube([[-.62, 2.5, .3], [-.82, 2.65, .3], [-.62, 2.86, .3], [-.42, 2.65, .3], [-.62, 2.5, .3]], .022, GOLD2, { n: 4 });
  });
}
function lotusLamp(K, col) { K.lathe(0, 0, [[.06, -.13], [.18, 0], [.07, .13]], col, { n: 6, g: .85 }); }
const LOTUS = [0xd8485a, 0xe88a2e, 0xe9c23a, 0x5fae5a, 0x3f86c4, 0xd86aa0, 0xf2ead8];

export const site = {
  id: 'yonggungsa', x: HX, z: HZ, show: 1100, near: 330, sea: 1,
  probes: [P(0, 0), P(-45, -61), P(-12, -61), P(7, -41), P(33, -105), P(40, 0)],
  *build(K, { ground, hero, streamer }) {
    const hy = hero?.('busan-haedong-yonggungsa') ?? ground(HX, HZ);
    // 1. guardians, facing the walkers across the approach
    const line = walk(APPROACH.slice(0, 2), .1), n = line.length - 1;
    HEADS.forEach((k, i) => { const [x, z, ux, uz] = line[Math.round(n * (i + .3) / 12)], sx = x - uz * -2.6, sz = z + ux * -2.6; K.at(sx, ground(sx, sz), sz, Math.atan2(-uz, ux), () => { guardian(K, k, i); K.block(0, 0, 1, .95, 2.3); }); });
    yield; // paving of the approach
    for (let pass = 0, R = walk(APPROACH, 1.2); pass < 1; pass++) for (let i = 1; i < R.length; i++) { const c = (r, s) => { const x = r[0] - r[3] * s * 1.7, z = r[1] + r[2] * s * 1.7; return [x, ground(x, z) + .05, z]; }; K.tone(.92 + rnd(i, 5) * .16, () => K.quad(c(R[i - 1], 1), c(R[i], 1), c(R[i], -1), c(R[i - 1], -1), 0xa39c8f)); }
    // 2. pagoda and gate
    { const [x, z] = LL(35.18894, 129.22252), a = [x + 1.4, z + 5.2]; K.at(a[0], ground(...a), a[1], .5, () => { pagoda(K); K.block(0, 0, 4.4, 4.4, 12); }); }
    { const [a, b] = [DOWN[0], DOWN[1]], yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); K.at(a[0], ground(...a) + .1, a[1], yaw + Math.PI, () => gate(K)); }
    yield; // 3. 108 steps, low walls, lanterns
    const flight = K.stairs(ground, DOWN, { w: 2.5, n: 108, tread: [0xaaa498, 0xb6b0a3], riser: 0x8a857a, side: [.42, 0xa8a296], lift: .12 });
    const total = walk(DOWN, .5).length * .5;
    K.near(() => { for (let i = 1; i < 21; i++) { const [x, y, z, ux, uz] = flight(i / 21); for (const s of [-1, 1]) { const a = x - uz * s * 1.62, b = z + ux * s * 1.62; if (Math.hypot(a - HX, b - HZ) < HEROCLEAR + 6) continue; K.at(a, Math.max(y + .1, ground(a, b)), b, Math.atan2(ux, uz), () => lantern(K, .92)); } } });
    yield; this.info = { hy, total };
    // 4. path along the shore to the sunrise rock
    { const R = walk(SHORE, 1); for (let i = 1; i < R.length; i++) { const c = (r, s) => { const x = r[0] - r[3] * s * .95, z = r[1] + r[2] * s * .95; return [x, Math.max(ground(x, z), ground(r[0], r[1])) + .07, z]; }; K.quad(c(R[i - 1], 1), c(R[i], 1), c(R[i], -1), c(R[i - 1], -1), i % 2 ? 0xa59e90 : 0x9b9486); }
      K.near(() => { for (let i = 3; i < R.length; i += 5) { const r = R[i], a = r[0] - r[3] * -1.35, b = r[1] + r[2] * -1.35; K.at(a, ground(a, b), b, 0, () => lantern(K, .85)); } }); }
    { const [x, z] = JIJANG, y = Math.max(ground(x, z), 1.2) + 1.5; for (let i = 0; i < 9; i++) { const a = i * .7, r = 2.2 + rnd(i, 9) * 2.4; K.rock(x + Math.cos(a) * r, y - 1.9 + rnd(i, 8) * .5, z + Math.sin(a) * r, 1.7 + rnd(i, 7) * 1.2, ROCK[i % 4], { seed: i, h: .7 }); } K.rock(x, y - 1.8, z, 3.4, ROCK[0], { seed: 40, h: .55, n: 9 }); K.at(x, y, z, Math.PI / 2 - .3, () => { jijang(K); K.block(0, 0, 3, 3, 3); }, .9); }
    yield; // 5. boulders where the land meets the sea and under the terrace
    let boulders = 0; const wet = (x, z) => ground(x, z) < .6, way = [...walk(SHORE, 2), ...walk(DOWN, 2)];
    for (let gx = -30; gx <= 78; gx += 5) for (let gz = -124; gz <= 62; gz += 5) {
      const x = HX + gx + (rnd(gx, gz) - .5) * 4, z = HZ + gz + (rnd(gz, gx) - .5) * 4, y = ground(x, z), d = Math.hypot(x - HX, z - HZ);
      if (d < HEROCLEAR || y > 7.5 || Math.hypot(x - JIJANG[0], z - JIJANG[1]) < 6) continue;
      let shore = wet(x, z) ? 0 : 1; for (const [a, b] of [[9, 0], [-9, 0], [0, 9], [0, -9]]) shore |= wet(x + a, z + b) ? 2 : 0; if (wet(x, z)) { shore = 0; for (const [a, b] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) if (!wet(x + a, z + b)) shore = 2; }
      const slope = Math.hypot(ground(x + 3, z) - ground(x - 3, z), ground(x, z + 3) - ground(x, z - 3)) / 6, v = rnd(x, z);
      if (!(shore & 2 ? v < .6 : y > .6 && v < .1 + slope * .6) || way.some(([a, b]) => Math.hypot(a - x, b - z) < 4)) continue;
      const r = shore & 2 ? 1.5 + v * 2.6 : .9 + v * 2.2; K.rock(x, Math.max(y, -.6) - r * .15, z, r, ROCK[Math.floor(v * 97) % 4], { seed: gx + gz * 3, h: .75, n: 7, m: 4 }); if (++boulders > 90) break;
    }
    yield; // the cliff that carries the terrace: large faces along its sea side
    for (let i = 0; i < 16; i++) { const a = -1.75 + i / 15 * 2.5, r = 35.5 + rnd(i, 21) * 3, x = HX + Math.cos(a) * r, z = HZ + Math.sin(a) * r, y = ground(x, z); if (way.some(([p, q]) => Math.hypot(p - x, q - z) < 5)) continue; K.rock(x, y - .4, z, 2.8 + rnd(i, 22) * 1.6, ROCK[i % 4], { seed: 60 + i, h: .95, n: 7, m: 4 }); }
    yield; // 6. lotus lanterns on wires over the last turns of the steps and the lower court
    K.near(() => {
      const strings = [];
      for (let i = 0; i < 5; i++) { const a = flight(.02 + i * .05), b = flight(.12 + i * .05); strings.push([[a[0] - a[4] * 1.7, a[1] + 3.0, a[2] + a[3] * 1.7], [b[0] + b[4] * 1.7, b[1] + 3.0, b[2] - b[3] * 1.7]]); }
      const c = Math.cos(127.04 * Math.PI / 180), s = Math.sin(127.04 * Math.PI / 180), at = (u, v, y) => [HX + u * c + v * s, hy + y, HZ - u * s + v * c];
      for (let i = 0; i < 5; i++) strings.push([at(-15.5, 11.5 + i * 3.2, 4.4), at(2.6, 12 + i * 3.3, 4.6)]);
      for (const u of [-15.5, 2.6]) for (const v of [11, 25.4]) { const p = at(u, v, .9); K.cyl(p[0], p[1], p[2], .05, 3.9, 0x6b5a48, { n: 5 }); }
      for (const [j, u] of [-15.5, 2.6].entries()) K.tube([at(u, 11, 4.5), at(u, 25.6, 4.5)], .015, 0x3a3a3a, { n: 3 });
      strings.forEach(([a, b], m) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), N = Math.max(3, Math.round(L / 1.75)), q = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * .35, a[2] + (b[2] - a[2]) * t]; K.tube([0, .5, 1].map(q), .012, 0x3a3a3a, { n: 3 }); for (let i = 1; i < N; i++) { const p = q(i / N); K.at(p[0], p[1] - .16, p[2], 0, () => lotusLamp(K, LOTUS[(i * 3 + m) % 7])); } });
    });
  },
};
