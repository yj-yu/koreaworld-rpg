// The shapes of Seoul Jungang market (jungang-plan.js says where): wine red trusses under the roof, strips of cloth, globe lamps, lanterns, posts, both gates,
//   the signs that hang out over the aisle, glass counters with chicken, trotters and offal, racks of half dried fish, rice cakes, greens, the corn seller.
//   Straight steel goes into the shared street box pool (no draw call of its own), all else into the maker of the market kit (kit/build.js), glass into arrays.
//   Sizes and colours by eye from the photographs named in jungang-plan.js (추정).
import { BAY, BENCHES, CARTS, chance, CORN, EAVE, FRONTS, GAPS, HALF, LINE, LONG, leanAt, midX, POSTS, SLOW, STAIRS, STALLS, TABLES } from './jungang-plan.js';
import { ALLEYS, BANNER, FACES, HANGING, NAMES } from './jungang-names.js';
const { sin, cos, PI, hypot, max, min, abs } = Math;
export const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const WINE = lin(0x742630), RUST = lin(0x5c2026), STEEL = lin(0xb9bec0), DULL = lin(0x8b9193), DARK = lin(0x2b2d30), WHITE = lin(0xe9e8e2), GREY = lin(0xb4b7b6), WOOD = lin(0x8a6238), BLUE = lin(0x2c5a96), RED = lin(0xc3202a), GREEN = lin(0x2e7d46), CREAM = lin(0xd9cfb8);
const LIME = lin(0xa2b63a), SKIN = lin(0xb3a88f), CLOTH = [lin(0x4a4745), lin(0xc9b797), lin(0x74352f)];
/** height of the roof sheet over the ground, o metres from the middle line (the numbers of laneRoof in ../props-ext/market-arcade-look.js) */
export const roofAt = o => { o = abs(o); return o < 2.1 ? EAVE + 1.575 : o < HALF ? EAVE + 1.575 * (HALF - o) / (HALF - 2.1) : EAVE - 1.25 - .5 * (o - HALF) / 2.6; };

/** Straight bars for the box pool: beam([x, y, z], [x, y, z], width, colour) */
export function bars() {
  const M = [], C = [];
  return {
    beam(a, b, w, c, h = w) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = hypot(...d); if (L < .01) return; const X = d.map(v => v / L), f = hypot(X[0], X[2]), S = f > .02 ? [-X[2] / f, 0, X[0] / f] : [1, 0, 0], U = [S[1] * X[2] - S[2] * X[1], S[2] * X[0] - S[0] * X[2], S[0] * X[1] - S[1] * X[0]];
      M.push(d[0], d[1], d[2], 0, U[0] * h, U[1] * h, U[2] * h, 0, S[0] * w, S[1] * w, S[2] * w, 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 1); C.push(...c);
    },
    get n() { return C.length / 3; }, arrays: () => [new Float32Array(M), new Float32Array(C), C.length / 3],
  };
}

/** The space frame under the roof, a truss every 4 m with posts under every second one, and the steel of both gates */
export function steel(B, ground) {
  const G = z => ground(midX(z), z), at = (o, u, z) => [midX(z) + o, G(z) + u, z], T = POSTS.flatMap((z, i) => (i < POSTS.length - 1 ? [z, z + BAY / 2] : [z]));
  const top = o => roofAt(o) - .16, low = [[-HALF, 6.15], [-3.7, 6.62], [-2.05, 7.05], [0, 7.2], [2.05, 7.05], [3.7, 6.62], [HALF, 6.15]], hi = [-4.5, -2.9, -1.05, 1.05, 2.9, 4.5];
  T.forEach((z, i) => {
    const t = (o, u) => at(o, u, z), next = T[i + 1];
    for (let k = 1; k < low.length; k++) { B.beam(t(...low[k - 1]), t(...low[k]), .075, WINE); const h = hi[k - 1]; B.beam(t(...low[k - 1]), t(h, top(h)), .05, RUST); B.beam(t(h, top(h)), t(...low[k]), .05, RUST); }
    for (const s of [-1, 1]) {
      B.beam(t(s * HALF, top(HALF - .01)), t(s * 2.1, top(2)), .07, WINE); B.beam(t(s * HALF, 6.15), t(s * HALF, top(HALF - .01)), .06, WINE);
      B.beam(t(s * HALF, 6.15), t(s * 7.75, 5.05), .06, WINE); B.beam(t(s * HALF, 5.5), t(s * 7.75, 5.05), .05, RUST); B.beam(t(s * 6.5, 5.6), t(s * 6.4, 5.28), .045, RUST);
    }
    B.beam(t(-2.1, top(0)), t(2.1, top(0)), .06, WINE);
    if (next === undefined) return;
    const m = (z + next) / 2;
    for (const s of [-1, 1]) {
      // along the street: chords, and diagonals between the trusses (the lattice that fills every photograph)
      for (const [o, u, w] of [[HALF, 6.15, .07], [3.7, 6.62, .05], [2.05, 7.05, .06], [2.9, top(2.9), .05], [4.5, top(4.5), .05]]) B.beam(at(s * o, u, z), at(s * o, u, next), w, WINE);
      for (const [a, ua, b, ub] of [[HALF, 6.15, 4.5, top(4.5)], [3.7, 6.62, 2.9, top(2.9)], [2.05, 7.05, 2.9, top(2.9)]]) { B.beam(at(s * a, ua, z), at(s * b, ub, m), .045, RUST); B.beam(at(s * b, ub, m), at(s * a, ua, next), .045, RUST); }
      B.beam(at(s * 7.75, 5.05, z), at(s * 7.75, 5.05, next), .06, WINE);
    }
    B.beam(at(-1.05, top(1), z), at(-1.05, top(1), next), .05, WINE); B.beam(at(1.05, top(1), z), at(1.05, top(1), next), .05, WINE);
  });
  gates(B, G);
}
// ---- the gates. South (Toegye-ro): a white lattice board over the whole width. North (Majang-ro): white louvres with an arch cut out
const SOUTH = { z: 80.6, w: 14.2, lo: 5.0, hi: 9.1 }, NORTH = { z: -198.8, w: 15.4, lo: 4.6, hi: 9.6 };
function gates(B, G) {
  { const { z, w, lo, hi } = SOUTH, x = midX(z), y = G(79), p = (o, u, d = 0) => [x + o, y + u, z + d];
    for (const o of [-w / 2, -5.4, 5.4, w / 2]) B.beam(p(o, 0), p(o, hi), .22, GREY); for (const u of [lo, (lo + hi) / 2, hi]) B.beam(p(-w / 2, u), p(w / 2, u), .12, WHITE);
    const n = 40; for (let i = 0; i <= n; i++) B.beam(p(-w / 2 + w * i / n, lo, .05), p(-w / 2 + w * i / n, hi, .05), .035, WHITE); for (let k = 1; k < 12; k++) B.beam(p(-w / 2, lo + (hi - lo) * k / 12, .05), p(w / 2, lo + (hi - lo) * k / 12, .05), .03, WHITE);
    B.beam(p(-w / 2, lo - .3, .02), p(w / 2, lo - .3, .02), .14, DARK, .42); }
  { const { z, w, lo, hi } = NORTH, x = midX(z), y = G(-197), p = (o, u, d = 0) => [x + o, y + u, z + d];
    for (const s of [-1, 1]) { B.beam(p(s * w / 2, 0), p(s * w / 2, hi), .24, WHITE); B.beam(p(s * 5.7, 0), p(s * 5.7, lo + 1.2), .24, WHITE); }
    // louvres stop at the arch: its foot 5.7 m out, its crown 6.7 m high
    const R = 5.7, foot = 3.4, rise = 3.3, arch = u => u <= foot ? R : u >= foot + rise ? 0 : R * Math.sqrt(1 - ((u - foot) / rise) ** 2);
    for (let u = foot; u <= hi; u += .2) { const a = arch(u); if (a < .05) B.beam(p(-w / 2, u), p(w / 2, u), .05, WHITE, .11); else for (const s of [-1, 1]) B.beam(p(s * a, u), p(s * w / 2, u), .05, WHITE, .11); }
    let q = null; for (let i = 0; i <= 14; i++) { const a = PI * i / 14, r = p(cos(a) * R, foot + sin(a) * rise, -.02); if (q) B.beam(q, r, .16, WHITE); q = r; } }
}

// ---- helpers over the maker
export function tools(m) {
  const quad = (a, b, c, d, col, lit = 0) => m.face(a, b, c, d, { col, lit });
  const T = {
    m, quad,
    /** a round thing standing on y: [radius, height] from below */
    turn(x, y, z, prof, col, { n = 8, lit = 0, top = true } = {}) {
      const p = (r, u, i) => [x + r * cos(i / n * 2 * PI), y + u, z - r * sin(i / n * 2 * PI)];
      for (let k = 1; k < prof.length; k++) { const [r, u] = prof[k - 1], [R, U] = prof[k]; for (let i = 0; i < n; i++) quad(p(r, u, i), p(r, u, i + 1), p(R, U, i + 1), p(R, U, i), col, lit); }
      if (top) { const [r, u] = prof.at(-1); for (let i = 0; i < n; i += 2) quad([x, y + u, z], p(r, u, i), p(r, u, i + 1), p(r, u, i + 2), col, lit); }
      return T;
    },
    ball(x, y, z, r, col, lit, n = 8) { const q = PI / 5; return T.turn(x, y, z, [1, 2, 3, 4].reduce((l, k) => [...l, [r * sin(q * k), -r * cos(q * k)]], [[r * .12, -r]]).concat([[r * .12, r]]), col, { n, lit, top: false }); },
    /** a sign seen from both sides, hung across the aisle or along it */
    twin(name, x, y, z, yaw, w, h, lit, col) { const k = .05; m.card(name, x + sin(yaw) * k, y, z + cos(yaw) * k, yaw, { w, h, lit, col }); m.card(name, x - sin(yaw) * k, y, z - cos(yaw) * k, yaw + PI, { w, h, lit, col }); },
  };
  return T;
}

const ALU = lin(0xc9cccb), TIN = lin(0x9da1a1);
/** A shop below its sign, x at the wall of the house: what is seen inside as a picture 16 cm behind the frame, and a rolled up shutter, sliding doors or the shutter let down */
function shop(m, name, x, y, z, side, l) {
  const [inside, front, cloth] = FACES[name] || FACES.bare1, w = l - .24, yaw = side * -PI / 2, r0 = chance(z * 1.7), at = (r, u, f) => [x - side * f, y + u, z + side * r], box = (r, u, f, W, H, D, col, o) => { const p = at(r, u, f); m.box(p[0], p[1], p[2], yaw, W, H, D, col, o); };
  const pic = (cell, r, u, f, W, H, o) => m.face(at(r - W / 2, u, f), at(r + W / 2, u, f), at(r + W / 2, u + H, f), at(r - W / 2, u + H, f), { cell, ...o }), stripe = r0 < .55 ? 'shutR' : 'shutB', wide = W => max(1, Math.round(W / 3.7));
  if (front === 'shut') { const n = wide(w); for (let i = 0; i < n; i++) pic(stripe, -w / 2 + w * (i + .5) / n, .02, .10, w / n, 3.2, { lit: .05 }); if (n > 1) box(0, 0, .13, .06, 3.2, .06, TIN); }
  else {
    const top = front === 'open' ? 2.78 : 3.16, n = wide(w), warm = chance(z * 2.9), glow = .5 + .3 * chance(z * 4.1), col = warm < .5 ? [1, .92, .8] : warm < .8 ? [.95, .95, .9] : [.84, .9, .92];
    for (let i = 0; i < n; i++) pic((inside === 'in_store' && chance(z * 8.3) < .5 ? 'in_kitchen' : inside) + (inside !== 'ceramics' && chance(z * 6.7 + i) < .5 ? '_m' : ''), -w / 2 + w * (i + .5) / n, .06, .05, w / n, top - .06, { lit: glow, col }); box(0, 0, .12, w, .07, .18, TIN);
    if (front === 'open') {
      for (let i = 0; i < n; i++) pic(stripe, -w / 2 + w * (i + .5) / n, 2.76, .16, w / n, .44, { lit: .05 }); box(0, 2.72, .14, w, .05, .08, TIN); for (const s of [-1, 1]) box(s * (w / 2 - .03), 0, .12, .06, 2.76, .14, TIN); if (n > 1) box(0, 0, .12, .05, 2.76, .06, TIN);
    } else {
      const k = max(3, Math.round(w / .85)), a = w / k; for (let i = 0; i <= k; i++) box(-w / 2 + i * a, .07, .12 + .03 * (i & 1), .06, 3.1, .05, ALU); for (const [u, h] of [[.07, .42], [1.02, .05], [2.3, .09], [3.1, .06]]) box(0, u, .12, w, h, .045, ALU);
      for (let i = 0; i < k; i++) { const q = chance(z + i * 3.1); if (q < .3) pic('po' + (i * 3 + Math.floor(r0 * 40)) % 4, -w / 2 + (i + .5) * a, 1.3 + q, .155, .4, .53, { lit: .1 }); }
    }
  }
  if (cloth) pic(cloth, 0, 2.82, .27, min(w + .1, 3.7), .44, { lit: .06 });
  if (r0 < .6) pic('no' + ((side > 0 ? 0 : 5) + Math.floor(r0 * 8.3)), -l / 2, 2.35, .30, .26, .29, { lit: .05 });
  // what stands before the shop, right and left of the way in. Not where a stall and its keeper leave no room (the east side is narrow in places)
  const o = abs(x - midX(z)); if (front !== 'shut' && inside !== 'in_diner' && (o > 6.9 || !STALLS.some(t => t.side === side && abs(t.z - z) < l / 2 + 2))) for (const s of [-1, 1]) {
    const W = min(1.25, (w - .9) / 2), r = s * (w / 2 - W / 2 - .02), k = Math.floor(chance(z * 3.7 + s * 5) * 4), f = .5, face = { cell: 'boxes', all: true, tint: [1, 1, 1] }; if (W < .7) continue;
    if (inside === 'in_grocer' || inside === 'in_butcher') for (let i = 0; i < 2; i++) {
      const q = r + (i - .5) * W / 2, h = 1 + (k + i) % 3; if (inside === 'in_butcher') { for (let j = 0; j < h + 1; j++) box(q, j * .25, f, W / 2 - .03, .24, .34, WHITE, { cell: 'foam', all: true }); continue; }
      const c = [BLUE, GREEN, RED, DARK][(k + i * 2) % 4]; for (let j = 0; j < h; j++) box(q, j * .27, f, W / 2 - .03, .26, .38, c.map(v => v * .7), { cell: 'crate', all: true, open: true, tint: c.map(v => v * 1.5) }); m.tray(['radish', 'onion', 'cabbage', 'potato', 'scallion', 'carrot'][(k * 2 + i * 3 + (s > 0 ? 1 : 0)) % 6], ...at(q, h * .27 - .03, f), yaw, { w: W / 2 - .06, d: .36, far: true });
    } else {
      box(r, 0, f, W, .68, .46, k & 1 ? STEEL : lin(0x9a9184)); box(r, .68, f, W + .04, .03, .5, k & 1 ? DULL : WOOD);
      if (k < 2) for (let i = 0; i < 2; i++) { const p = at(r + (i - .5) * W * .5, .71, f), R = min(.23, W * .23); tools(m).turn(...p, [[R * .8, 0], [R, .13], [R + .012, .14]], lin(0x7a3324), { n: 10, top: false }); disc({ m }, ['redchilli', 'beans', 'redchilli', 'chestnuts'][(k + i) % 4], p[0], p[1] + .10, p[2], R * .95, .6); }
      else box(r, .71, f, W, .5, .34, CREAM, { ...face, cell: ['eggs', 'boxes'][k - 2] });
      if (chance(z * 9.1 + s) < .5) box(r, .02, f + .26, W * .9, .44, .04, CREAM, { ...face, cell: k & 1 ? 'packs' : 'cartons', all: false });
    }
  }
  // outdoor units stand on the ledge over the band
  if (chance(z * 5.3) < .45) box((chance(z) - .5) * w * .5, 4.27, .22, .8, .58, .3, lin(0xc9c6b8), { cell: 'ac', tint: [1, 1, 1] });
}
/** What always stands: posts, cloth, lamps, lanterns, hanging signs, gate letters, benches, floor letters, stairs */
export function frame(m, ground) {
  const T = tools(m), G = z => ground(midX(z), z), X = midX;
  // cloth between the trusses: three strips of charcoal, sand and wine red that change places, sagging
  const zs = []; for (let z = LINE[0][1] + .2; z < LINE.at(-1)[1] - 1; z += BAY / 2) zs.push(z);
  zs.forEach((z, i) => { const n = 4, w = 1.02, turn = (i >> 1) % 3; for (let k = 0; k < 3; k++) for (let j = 0; j < n; j++) {
    const a = j / n, b = (j + 1) / n, s = q => 6.98 - .30 * 4 * q * (1 - q) - .05 * sin(i * 2.1 + k + q * 5), za = z + a * BAY / 2, zb = z + b * BAY / 2, l = (k - 1.5) * w, r = l + w, ya = G(za) + s(a), yb = G(zb) + s(b);
    const col = CLOTH[(k + turn) % 3].map(v => v * (.86 + .28 * chance(i * 3 + k))); T.quad([X(za) + l, ya, za], [X(za) + r, ya, za], [X(zb) + r, yb, zb], [X(zb) + l, yb, zb], col, .1);
  } });
  // globes on thin wires, some lower than others, not one in every place
  for (let i = 0, z = -193; z < 76; z += 2.3, i++) { const o = [-1.7, 1.3, -.4, 2.0, -2.4][i % 5] + (chance(i) - .5) * .4, y = G(z) + 5.35 + chance(i + 40) * .75; if (chance(i + 9) < .12) continue; T.ball(X(z) + o, y, z, .2 + .06 * (i % 3 === 0), WHITE, .55, 8); m.box(X(z) + o, y + .17, z, 0, .012, 1.2, .012, DARK); }
  // posts: round, grey white, a pinkish coat on some; a lantern on each, red over blue
  POSTS.forEach((z0, i) => { for (const s of [-1, 1]) {
    const x = X(z0) + s * HALF, z = z0 - s * HALF * leanAt(z0), y = G(z), pink = z > -20 && z < 40; T.turn(x, y, z, [[.19, 0], [.19, .12], [.15, .14], [.15, 6.2]], GREY, { n: 10, top: false }); if (pink) T.turn(x, y + .35, z, [[.158, 0], [.158, 2.7]], lin(0xb98a86), { n: 10, top: false });
    m.box(x - s * .42, y + 4.15, z, 0, .5, .03, .03, DARK); for (const [u, c] of [[3.82, RED], [3.52, lin(0x24479c)]]) T.turn(x - s * .55, y + u, z, [[.12, 0], [.135, .15], [.12, .3]], c, { n: 6, lit: .5, top: u > 3.7 });
  } });
  // the lime green band over the shops: a cornice that throws a shadow, the panel with the shop's own sign, a dark lip, a pilaster between two shops
  const edge = LIME.map(v => v * 1.12), under = LIME.map(v => v * .5);
  for (const side of [-1, 1]) FRONTS[side].forEach(([a, b, off], i) => {
    const list = NAMES[side][i], sum = list.reduce((s, q) => s + q[1], 0); let z0 = a;
    for (const [name, part] of list) {
      const l = (b - a) * part / sum, z = z0 + l / 2, x = X(z) + side * (off - .16), y = G(z), yaw = side * -PI / 2, k = m.cells['f_' + name], f = x - side * .075; z0 += l;
      m.box(x, y + 3.30, z, yaw, l, .80, .12, LIME); m.face([f, y + 3.31, z - side * l / 2], [f, y + 3.31, z + side * l / 2], [f, y + 4.09, z + side * l / 2], [f, y + 4.09, z - side * l / 2], { cell: 'f_' + name, lit: k.lit || .28 });
      m.box(x - side * .10, y + 4.10, z, yaw, l + .02, .10, .34, edge); m.box(x - side * .06, y + 4.20, z, yaw, l + .02, .05, .24, LIME); m.box(x - side * .05, y + 3.22, z, yaw, l, .08, .2, under);
      m.box(x - side * .02, y, z0, yaw, .24, 3.24, .16, LIME.map(v => v * .86)); m.box(x - side * .10, y, z0, yaw, .15, 3.2, .03, LIME.map(v => v * 1.05)); shop(m, name, X(z) + side * off, y, z, side, l);
      // a tube or two spots over the sign
      if ((k.lit || 0) < .4 && chance(z * 3) < .7) for (const s of [-.3, .3]) { m.box(x - side * .36, y + 4.05, z + s * l, yaw, .16, .05, .1, WHITE, { lit: .5 }); }
    }
  });
  // over every side street a lintel of the same green with its plate: number, and what is sold there
  for (const side of [-1, 1]) GAPS[side].forEach(([a, b], i) => {
    const name = ALLEYS[side][i]; if (!name) return; const z = (a + b) / 2, near = FRONTS[side].filter(f => abs(f[1] - a) < 2.5 || abs(f[0] - b) < 2.5), off = near.reduce((s, f) => s + f[2], 0) / near.length, x = X(z) + side * (off - .2), y = G(z), yaw = side * -PI / 2, l = b - a, c = m.cells['f_' + name], w = min(l - .3, c.w * 1.2), f = x - side * .1;
    m.box(x, y + 3.55, z, yaw, l + .3, .92, .14, LIME); m.box(x - side * .10, y + 4.47, z, yaw, l + .4, .1, .36, edge); m.box(x - side * .02, y + 3.62, z, yaw, w, .78, .16, WHITE); m.face([f, y + 3.62, z - side * w / 2], [f, y + 3.62, z + side * w / 2], [f, y + 4.4, z + side * w / 2], [f, y + 4.4, z - side * w / 2], { cell: 'f_' + name, lit: .08 });
  });
  POSTS.slice(1).forEach((z1, i) => { const z0 = POSTS[i], c = SKIN.map(v => v * (.8 + .35 * chance(i))); for (const s of [-1, 1]) { const A = X(z0) + s * (HALF + .02), B = X(z0) + s * (HALF + 2.58), C = X(z1) + s * (HALF + 2.58), D = X(z1) + s * (HALF + .02), u = EAVE - 1.36, v = u - .5, q = [[A, G(z0) + u, z0], [D, G(z1) + u, z1], [C, G(z1) + v, z1], [B, G(z0) + v, z0]]; s > 0 ? T.quad(q[3], q[2], q[1], q[0], c, .2) : T.quad(...q, c, .2); } });
  // boxes that hang over the aisle, seen from both sides, on a bar from the post side; and the banner across the street
  for (const [name, z, side, o, up, w, h] of HANGING) {
    const x = X(z) + side * o, y = G(z) + up, round = name[0] === 'r'; T.twin(name, x, y, z, 0, w, h, .75);
    if (round) for (let i = 0; i < 20; i++) { const p = k => { const a = k / 20 * 2 * PI; return [x + cos(a) * w * .492, y + h / 2 + sin(a) * h * .492]; }, [a, b] = p(i), [c, d] = p(i + 1); T.quad([a, b, z + .05], [a, b, z - .05], [c, d, z - .05], [c, d, z + .05], lin(0xc9ccca)); }
    else m.box(x, y, z, 0, w - .02, h, .09, lin(0xb9bcb9)); for (const q of [-.3, .3]) m.box(x + q * w, y + h - (round ? .12 * h : 0), z, 0, .02, 6.1 - up - h + (round ? .12 * h : 0), .02, DARK);
  }
  { const { z, w, h, y: up } = BANNER, x = X(z), y = G(z) + up; m.card('banner', x, y, z, 0, { w, h, lit: .06 }); m.card('banner', x, y, z - .012, PI, { w, h, lit: .06 }); for (const s of [-1, 1]) for (const u of [.04, h - .04]) m.box(x + s * (w / 2 + (HALF - w / 2) / 2), y + u, z, 0, HALF - w / 2, .012, .012, WHITE); }
  // letters of the gates
  { const { z, w, lo, hi } = SOUTH, x = X(z), y = G(79); for (const k of [0, 1]) m.card('gate', x, y + 7.3, z + .10 + k * .05, 0, { w: 8.6, h: 1.62, col: k ? undefined : [.35, .3, .3], lit: k * .35 }); for (const k of [0, 1]) m.card('gate2', x + (1 - k) * .05, y + 5.72 + k * .03, z + .11 + k * .05, 0, { w: 8.0, h: 1.3, col: k ? undefined : [.05, .05, .06], lit: k * .35 }); m.card('gate3', x, y + lo - .5, z + .10, 0, { w: 5.2, h: .4, lit: .2 }); for (const s of [-1, 1]) m.card('under', x + s * (w / 2 - 1.0), y + 3.9, z + .10, 0, { w: 1.95, h: .56, lit: .3 }); void hi; }
  { const { z } = NORTH, x = X(z), y = G(-197); for (const k of [0, 1]) m.card('gate', x, y + 7.95, z - .10 - k * .05, PI, { w: 6.9, h: 1.36, col: k ? undefined : [.35, .3, .3], lit: k * .35 }); for (const k of [0, 1]) m.card('gate2', x - (1 - k) * .04, y + 6.93 + k * .02, z - .11 - k * .05, PI, { w: 5.4, h: .85, col: k ? undefined : [.05, .05, .06], lit: k * .35 }); }
  // red round benches with a dark top, two rounds grown together
  for (const b of BENCHES) { const y = G(b.z); for (const [dx, dz, r] of [[0, -.95, .72], [.28, .05, .6], [-.05, 1.0, .72]]) { T.turn(b.x + dx, y, b.z + dz, [[r - .05, 0], [r - .05, .06], [r, .07], [r, .4]], lin(0xa8252b), { n: 14, top: false }); T.turn(b.x + dx, y + .4, b.z + dz, [[r + .03, 0], [r + .03, .055]], lin(0x33291f), { n: 14 }); } }
  for (const z of SLOW) { const y = G(z) + .022, x = X(z) + 1.7; m.face([x - 1.1, y, z + .8], [x + 1.1, y, z + .8], [x + 1.1, y, z - .8], [x - 1.1, y, z - .8], { cell: 'slow' }); }
  for (const c of CARTS) tarp(T, (r, u, f) => [X(c.z) + c.o - f, G(c.z) + u, c.z + r], { n: c.z, yaw: PI / 2 }, 1.3);
  STAIRS.forEach(s => stairs(T, G, s)); corn(T, G); return T;
}
// the way down: a wall of dark stone with a steel rail round the opening, steps, the orange and blue box over it
function stairs({ m, turn, quad }, G, { z, side }) {
  const x = midX(z) + side * (HALF + .15), y = G(z) + .012, w = 1.7, l = 4.4, x0 = x - w / 2, x1 = x + w / 2, a = z - l / 2, b = z + l / 2, top = lin(0xb9b4aa), wall = lin(0x3a3b3c);
  // the ground of the game stays whole, so the opening is a dark inside of walls one metre high with steps drawn towards the depth
  for (const q of [x0, x1]) { m.box(q, y, z, 0, .16, .92, l, wall); m.box(q, y + .92, z, 0, .24, .07, l + .1, top); for (const e of [a + .3, z, b - .3]) m.box(q, y + .99, e, 0, .045, .22, .045, STEEL); m.box(q, y + 1.2, z, 0, .06, .06, l - .3, STEEL); }
  m.box(x, y, a, 0, w, .92, .16, wall); m.box(x, y + .92, a, 0, w + .2, .07, .24, top);
  for (let i = 0; i < 7; i++) { const d = b - .1 - i * .3, k = 1 - i / 7.5, c = lin(0x9a968c).map(v => v * k * k); quad([x0 + .08, y + .004, d], [x1 - .08, y + .004, d], [x1 - .08, y + .004, d - .26], [x0 + .08, y + .004, d - .26], c); quad([x0 + .08, y + .005, d - .26], [x1 - .08, y + .005, d - .26], [x1 - .08, y + .005, d - .3], [x0 + .08, y + .005, d - .3], [.35 * k, .24 * k, .02]); }
  quad([x0 + .08, y + .004, b - 2.2], [x1 - .08, y + .004, b - 2.2], [x1 - .08, y + .004, a + .08], [x0 + .08, y + .004, a + .08], [.006, .006, .007]);
  for (const q of [x0, x1]) m.box(q, y, b + .1, 0, .07, 3.3, .07, DULL); m.box(x, y + 2.42, b + .1, 0, 2.7, .76, .16, DARK); m.card('under', x, y + 2.43, b + .2, 0, { w: 2.66, h: .74, lit: .8 }); m.card('under', x, y + 2.43, b, PI, { w: 2.66, h: .74, lit: .8 }); void turn;
}
// the corn seller at the south mouth: steel bowls on red stools and green crates, small baskets of sweet potatoes, a yellow card
function corn(T, G) {
  const { m, turn } = T, { x, z } = CORN, y = G(z), stool = (a, b, c = RED) => { for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.box(a + i * .13, y, b + k * .13, 0, .035, .4, .035, c); m.box(a, y + .38, b, 0, .32, .05, .32, c); }, crate = (a, b, u = 0, c = GREEN) => m.box(a, y + u, b, 0, .5, .26, .36, c.map(v => v * .7), { cell: 'crate', all: true, open: true, tint: c.map(v => v * 1.6) });
  const bowl = (name, a, u, b, r, rim = STEEL) => { turn(a, y + u, b, [[r * .68, 0], [r, .15], [r + .015, .16]], rim, { n: 12, top: false }); disc(T, name, a, y + u + .12, b, r * .96); };
  crate(x - .9, z + .1); crate(x - .9, z + .1, .27); crate(x, z + .25); crate(x + .8, z + .05, 0, DARK); stool(x - .2, z - .55); stool(x + .55, z - .6);
  bowl('corn', x - .2, .43, z - .55, .33); bowl('corn', x - .9, .54, z + .1, .3); bowl('beans', x + .02, .27, z + .27, .34, lin(0xb5603c)); bowl('chestnuts', x + .8, .27, z + .07, .34, lin(0xc9a765)); bowl('beans', x + .55, .43, z - .6, .31);
  for (const [a, b, c] of [[-1.45, .55, 0xd13c6e], [-1.05, .75, 0xd13c6e], [-1.5, .95, 0x2f62b4], [-1.02, 1.12, 0xd13c6e], [-.55, .9, 0x2f62b4]]) { turn(x + a, y, z + b, [[.12, 0], [.17, .09]], lin(c), { n: 10, top: false }); disc(T, 'yams', x + a, y + .065, z + b, .165, .4); }
  m.card('c_corn', x + .2, y + 1.0, z - .5, .05, { w: .62, h: .62, back: true }); m.box(x + .2, y + .4, z - .53, 0, .02, .7, .02, WOOD); m.card('card2', x - .1, y + .42, z + .5, .2, { w: .24, h: .18, lean: .05 }); m.card('card1', x + .95, y + .42, z + .3, -.1, { w: .24, h: .18, lean: .05 });
  m.box(x - 1.6, y, z - .5, 0, .8, .7, .55, lin(0x9aa0a0)); m.tray('corn', x - 1.6, y + .7, z - .5, 0, { w: .78, d: .53 }); m.card('scale', x + 1.35, y, z - .3, .3, {}); m.box(x + 1.4, y, z + .3, 0, .42, .3, .3, CREAM, { cell: 'carton', all: true });
}
/** a round heap: the middle of a cell, in rings */
function disc({ m }, name, x, y, z, r, part = .5) { const c = m.cells[name]; if (!c) return; turnDisc(m, x, y - .012, z, r, UNDER[name] || CREAM); m.tray(name, x, y - .015, z, (x * 7 + z * 3) % 1, { w: r * 1.36, d: r * 1.36, up: part * .8 }); }
const UNDER = { corn: lin(0xd9cf9c), beans: lin(0x9a7f74), chestnuts: lin(0x3e1710), yams: lin(0x6b3540), gopchang: lin(0xc98f7e), giblets: lin(0x541a1c), greens: lin(0x1f4a18), trotters: lin(0x6b3a1c) };
function turnDisc(m, x, y, z, r, col) { const p = i => [x + r * cos(i * PI / 6), y, z - r * sin(i * PI / 6)]; for (let i = 0; i < 12; i += 2) m.face([x, y, z], p(i), p(i + 1), p(i + 2), { col }); }

// ---- stalls
const UP = { trotters: .42, feet: .45, giblets: .6, gopchang: .7 };
const KIND = {
  hen: { trays: ['chicken', 'chicken', 'feet', 'chicken', 'giblets', 'chicken'], back: ['feet', 'giblets', 'chicken', 'chicken', 'feet', 'chicken'] },
  jok: { trays: ['trotters', 'trotters', 'trotters', 'trotters', 'trotters', 'trotters'], back: ['trotters', 'gopchang', 'trotters', 'trotters', 'trotters', 'giblets'] },
  off: { trays: ['gopchang', 'giblets', 'gopchang', 'giblets', 'trotters', 'gopchang'], back: ['giblets', 'gopchang', 'trotters', 'giblets', 'gopchang', 'gopchang'] },
  gop: { }, rice: { }, dry: { },
};
const GREENS = ['spinach', 'scallion', 'radish', 'cabbage', 'redchilli', 'greenchilli', 'carrot', 'onion', 'potato', 'lettuce', 'cucumber', 'mushroom', 'garlic', 'greens', 'sweetpotato', 'tangerine', 'apple', 'persimmon'];
/** One stall with everything on it. pane(corners): glass or clear vinyl */
export function stall(T, s, y, pane, { far = false } = {}) {
  const { m, turn, quad } = T, c = cos(s.yaw), n = sin(s.yaw), P = (r, u, f) => [s.x + c * r + n * f, y + u, s.z - n * r + c * f], w = LONG, a = w / 2, r0 = chance(s.n + 3);
  const box = (r, u, f, W, H, D, col, o) => { const p = P(r, u, f); m.box(p[0], p[1], p[2], s.yaw, W, H, D, col, o); }, tray = (name, r, u, f, W, D, o) => { const p = P(r, u, f); m.tray(name, p[0], p[1], p[2], s.yaw, { w: W, d: D, far, ...o }); }, card = (name, r, u, f, o) => { const p = P(r, u, f); m.card(name, p[0], p[1], p[2], s.yaw, o); };
  const glass = (...q) => pane(q.map(p => P(...p))), pot = (r, u, f, prof, col, o) => { const p = P(r, u, f); turn(p[0], p[1], p[2], prof, col, o); };
  const lamps = (u, f, k = 5) => { for (let i = 0; i < k; i++) { const p = P(-a + w * (i + .5) / k, u, f); m.box(p[0], p[1] + .06, p[2], 0, .012, .25, .012, DARK); T.ball(...p, .055, [1, .95, .84], 1, 6); } };
  // four poles and a rail; the name stands on the house behind, as in the photographs
  const hood = (h = 2.36) => { for (const x of [-a + .03, a - .03]) { box(x, 0, .36, .045, h + .1, .045, DULL); box(x, 0, -.5, .045, h + .1, .045, DULL); box(x, h, -.07, .04, .04, .86, DULL); } box(0, h, .36, w, .04, .04, DULL); box(0, h, -.5, w, .04, .04, DULL); };
  if (!far) clutter(T, P, s, a);
  if (s.kind === 'shut') { tarp(T, P, s, a); return; }
  // clear vinyl let down at the ends against the draught, as on many stalls in winter
  for (const e of [-1, 1]) if (chance(s.n * 7 + e) < .4) for (let i = 0; i < 2; i++) { const f = -.5 + i * .43, b = .03 * (i ? -1 : 1); glass([e * a, .95, f], [e * (a + b), .95, f + .43], [e * a, 2.34, f + .43], [e * a, 2.34, f]); }
  const K = KIND[s.kind];
  if (K?.trays) {
    // a chilled counter: steel body, two rows of trays under a tube lamp, a sloping pane
    box(0, .08, 0, w, .66, .86, STEEL); box(0, 0, 0, w - .1, .08, .74, DARK); box(0, .16, .431, w - .12, .42, .012, s.n % 3 ? lin(0xd9dcdc) : lin([0x9c2328, 0x1f5a94, 0x2e6b46][s.n % 5 % 3]));
    for (let i = 0; i < 9; i++) box(-a + .3 + i * .05, .2, .439, .02, .12, .004, DARK);
    K.trays.forEach((g, i) => { tray(g, -a + .3 + i * .54, .76, .16, .52, .4, { tilt: .05, up: UP[g] ?? 1 }); box(-a + .3 + i * .54 + .27, .74, -.02, .012, .1, .82, STEEL); }); K.back.forEach((g, i) => tray(g, -a + .3 + i * .54, .83, -.24, .52, .38, { tilt: .05, up: UP[g] ?? 1 }));
    for (const x of [-a + .02, a - .02]) { box(x, .74, -.42, .035, .52, .035, STEEL); box(x, 1.24, -.13, .035, .03, .6, STEEL); } box(0, 1.24, .17, w, .03, .035, STEEL); box(0, 1.24, -.42, w, .03, .035, STEEL); box(0, 1.205, .1, w - .1, .03, .05, [1, .97, .92], { lit: 1 });
    glass([-a, .76, .43], [a, .76, .43], [a, 1.25, .18], [-a, 1.25, .18]); glass([-a, 1.265, .18], [a, 1.265, .18], [a, 1.265, -.42], [-a, 1.265, -.42]);
    card('card' + (1 + s.n % 2), -a * .5, 1.27, .1, { w: .24, h: .17, lean: .04 }); card('card2', a * .45, 1.27, .1, { w: .24, h: .17, lean: .04 });
    box(a - .35, 1.27, -.25, .3, .16, .24, WHITE); card('scale', a - .8, 1.27, -.25, { w: .26, h: .3 }); hood(); lamps(2.1, .1);
    if (r0 < .5) { for (let i = 0; i < 3; i++) glass([-a + i * 1.1, 1.3, .39], [-a + i * 1.1 + 1.0, 1.3, .39], [-a + i * 1.1 + 1.0, 2.34, .37], [-a + i * 1.1, 2.34, .37]); }
  } else if (s.kind === 'dry') {
    // a slatted rack of three steps, blue sheet round its foot
    for (const [f, u] of [[.32, .5], [-.08, .72], [-.48, .94]]) { box(0, u - .05, f, w, .04, .4, WOOD); for (let i = 0; i < 6; i++) { const g = (i + s.n + Math.round(f * 3)) % 3 ? 'dryfish' : 'flatfish'; tray(g, -a + .28 + i * .55, u - .008, f, .54, .4, { tilt: .05, up: 1.4 }); } }
    box(0, 0, .3, w, .45, .36, BLUE, { cell: 'tarp' }); box(0, 0, -.1, w - .02, .67, .4, WOOD); box(0, 0, -.5, w - .02, .89, .4, WOOD); for (const x of [-1.1, 0, 1.0]) card('card' + (1 + abs(Math.round(x + s.n)) % 4), x, .72 + .05, .1, { w: .24, h: .18, lean: .05 });
    hood(); lamps(2.05, .1, 4); foam(box, a, s.n);
  } else if (s.kind === 'rice') {
    box(0, .72, 0, w, .05, .92, WHITE); for (const x of [-a + .06, a - .06]) for (const f of [-.4, .4]) box(x, 0, f, .05, .72, .05, DULL); box(0, .06, .455, w, .66, .01, lin(0xf0ece0)); box(0, .2, .464, w, .1, .004, lin(0x8a3b2c));
    for (let i = 0; i < 6; i++) { tray('rice', -a + .3 + i * .54, .775, .22, .51, .38, {}); tray(i % 3 === 1 ? 'twist' : 'rice', -a + .3 + i * .54, .84, -.2, .51, .38, {}); } box(0, .77, -.2, w - .1, .07, .42, WHITE);
    for (const x of [-.8, .7]) card('card2', x, .86, .02, { w: .22, h: .16, lean: .04 }); hood(); lamps(2.05, .1, 4); glass([-a, .78, .47], [a, .78, .47], [a, 1.1, .47], [-a, 1.1, .47]);
  } else if (s.kind === 'gop') {
    // two wide pans, a tub of offal, bottles; drum stools stand in front (the player and the guests sit there)
    box(0, .1, -.2, w, .62, .62, STEEL); box(0, .72, -.2, w + .04, .03, .68, DULL); box(0, .68, .28, w, .04, .3, lin(0x9c7a4f)); for (const x of [-1.2, 1.2]) box(x, 0, .28, .05, .68, .05, DULL);
    for (const [x, g] of [[-1.05, 'gopchang'], [-.15, 'gopchang'], [.75, 'giblets']]) { pot(x, .75, -.2, [[.3, 0], [.39, .07], [.4, .08]], DARK, { n: 14, top: false }); const p = P(x, .79, -.2); disc(T, g, ...p, .37, .45); } pot(1.4, .75, -.22, [[.12, 0], [.16, .1]], RED, { n: 10, top: false }); { const p = P(1.4, .83, -.22); disc(T, 'greens', ...p, .15, .5); }
    for (let i = 0; i < 4; i++) pot(-1.45 + i * .95, .72, .3, [[.026, 0], [.026, .12], [.012, .17]], i % 2 ? RED : lin(0x3a5f2e), { n: 6 }); hood(); lamps(2.05, .1, 5); for (const r of SEATS) stool(T, P(r, 0, .82), s.n + r);
  } else if (s.kind === 'noodle') {
    box(0, .1, -.2, w, .66, .6, STEEL); box(0, .70, .3, w, .045, .34, lin(0xb98f58)); box(0, .1, .16, w, .6, .02, lin(0xe8e2d2)); for (const [x, r] of [[-1.1, .27], [-.4, .27], [.35, .22]]) { pot(x, .76, -.22, [[r, 0], [r, .34]], STEEL, { n: 14 }); pot(x, 1.1, -.22, [[r + .01, 0], [r * .6, .05]], DULL, { n: 14 }); pot(x, 1.15, -.22, [[.03, 0], [.03, .035]], DARK, { n: 6 }); }
    tray('greens', 1.0, .77, -.2, .42, .34, {}); box(1.42, .76, -.25, .22, .3, .22, WHITE); for (let i = 0; i < 5; i++) pot(-1.3 + i * .62, .745, .34, [[.05, 0], [.085, .055]], WHITE, { n: 10, top: false });
    hood(2.3); for (let i = 0; i < 2; i++) { const q = P(-a + (i + .5) * w / 2, 0, 0); void q; box(-a + (i + .5) * w / 2, 2.0, .4, w / 2, .36, .012, WHITE, { cell: 'awning' }); } lamps(1.95, .05, 5); for (const r of SEATS) stool(T, P(r, 0, .82), s.n + r);
  } else {
    // greens: plastic crates on three steps, sacks and boxes beside
    for (const [k, f, u] of [[0, .34, .22], [1, -.06, .44], [2, -.46, .66]]) for (let i = 0; i < 6; i++) { const col = [BLUE, GREEN, RED][(i + k + s.n) % 3], x = -a + .28 + i * .55; box(x, 0, f, .53, u - .02, .38, lin(0x7d5b38)); box(x, u - .02, f, .53, .14, .38, col.map(v => v * .7), { cell: 'crate', all: true, open: true, tint: col.map(v => v * 1.5) }); tray(GREENS[(i * 5 + k * 7 + s.n * 3) % GREENS.length], x, u + .01, f, .5, .35, { up: .75 }); if ((i * 3 + k + s.n) % 5 === 0) card('card' + (1 + (i + k) % 4), x, u + .17, f - .12, { w: .22, h: .165, lean: .03 }); }
    card('sack', a + .1, 0, -.1, { w: .46, h: .7 }); hood(2.25); lamps(2.0, .1, 4); if (s.n % 2) card('scale', -a - .1, .0, .1, {}); if (r0 < .6) for (let i = 0; i < 3; i++) box(.4 + i * .1, 2.1, -.45, .05, .15, .05, CREAM);
  }
}
/** what stands about between the stalls, by the posts and behind the keeper */
function clutter({ m, turn }, P, s, a) {
  const n = s.n, put = (r, u, f, w, h, d, col, o) => { const p = P(r, u, f); m.box(p[0], p[1], p[2], s.yaw + (chance(n + r * 9 + u) - .5) * .25, w, h, d, col, o); }, basket = (r, f, k, col) => { for (let i = 0; i < k; i++) turn(...P(r, i * .07, f), [[.17, 0], [.22, .15], [.235, .16]], col, { n: 10, top: false }); };
  const k = Math.floor(chance(n + 31) * 6), r = a + .3, tint = [BLUE, GREEN, RED, lin(0xd9a21b)][n % 4];
  if (k === 0) for (let i = 0; i < 3; i++) put(r, i * .25, .35, .5, .25, .32, WHITE, { cell: 'foam', all: true }); else if (k === 1) for (let i = 0; i < 2 + n % 3; i++) put(r, i * .27, .3, .5, .26, .36, tint.map(v => v * .7), { cell: 'crate', all: true, open: true, tint: tint.map(v => v * 1.5) });
  else if (k === 2) { basket(r, .42, 4, lin(0xb8322a)); basket(r - .05, -.1, 3, lin(0x2c5fa8)); } else if (k === 3) { put(r, 0, .3, .44, .3, .34, CREAM, { cell: 'carton', all: true }); put(r, .3, .32, .42, .28, .32, CREAM, { cell: 'carton', all: true }); }
  else if (k === 4) { const p = P(r, 0, .5); turn(...p, [[.075, 0], [.075, .42], [.03, .47], [.03, .52]], RED, { n: 8 }); put(r, 0, 0, .3, .32, .3, DARK); } else { turn(...P(r, 0, .4), [[.15, 0], [.17, .34], [.18, .35]], lin(0x3a62a6), { n: 10, top: false }); }
  if (s.side < 0 && k % 2) { put(.6 - (n % 3) * .7, 0, -2.05, .72, 1.85, .62, WHITE); const p = P(.6 - (n % 3) * .7, .2, -1.73); m.box(p[0], p[1], p[2], s.yaw, .62, 1.5, .02, lin(0x5b7480), { lit: .25 }); }
  if (s.side < 0 && k < 4) for (let i = 0; i < 3; i++) put(-1.2 + (i % 2) * .5, i > 1 ? .3 : 0, -1.95, .45, .3, .34, CREAM, { cell: i % 2 ? 'foam' : 'carton', all: true });
  if (chance(n + 8) < .5) m.card('bags', ...P(a - .32, 1.72, -.44), s.yaw, { w: .34, h: .44, back: true });
}
export const SEATS = [-1.05, -.35, .35, 1.05];
const stool = ({ turn, m }, [x, y, z], k) => { void m; turn(x, y, z, [[.15, 0], [.15, .02], [.14, .38]], chance(k) < .5 ? DULL : lin(0x5d6468), { n: 10, top: false }); turn(x, y + .38, z, [[.165, 0], [.165, .05]], chance(k + 2) < .5 ? RED : lin(0x3a3f46), { n: 10 }); };
export { stool };
function foam(box, a, n) { for (let i = 0; i < 3; i++) box(a + .02 - (i % 2) * .04, i * .25, -1.15, .52, .245, .34, WHITE, { cell: 'foam', all: true }); void n; }
// a stall that is shut: boxes under a blue sheet that hangs in folds, foam boxes at its foot
function tarp({ m }, P, s, a) {
  const f = (p, u, k) => P(p[0] * k, u, p[1] * k), ring = []; for (let i = 0; i < 16; i++) { const t = i / 16 * 2 * PI, q = max(abs(cos(t)), abs(sin(t))); ring.push([cos(t) / q * (a - .25), sin(t) / q * .48]); }
  for (let i = 0; i < 16; i++) { const p = ring[i], q = ring[(i + 1) % 16], k = [1.05 + .05 * (i % 2), 1.05 + .05 * ((i + 1) % 2)], h = [.98 + .1 * chance(s.n + i), .98 + .1 * chance(s.n + (i + 1) % 16)]; m.face(f(q, .16, k[1]), f(p, .16, k[0]), f(p, h[0], .97), f(q, h[1], .97), { cell: 'tarp', col: [.8, .8, .85] }); m.face(f(q, h[1], .97), f(p, h[0], .97), f(p, 1.16, .4), f(q, 1.16, .4), { cell: 'tarp', col: [.95, .95, 1] }); if (i % 2 === 0) m.face(f(ring[(i + 2) % 16], 1.16, .4), f(ring[(i + 1) % 16], 1.16, .4), f(p, 1.16, .4), P(0, 1.18, 0), { cell: 'tarp' }); }
  for (let i = 0; i < 5; i++) { const p = P(-a + .5 + i * .56, 0, .52); m.box(p[0], p[1], p[2], s.yaw, .54, .22, .3, WHITE, { cell: 'foam', all: true }); }
}
/** The tables that stand on the street from 18 h: a drum with a round top, stools, a lamp on a string is there already */
export function nightTables(T, ground) {
  for (const t of TABLES) { const y = ground(t.x, t.z); T.turn(t.x, y, t.z, [[.29, 0], [.29, .3], [.3, .31], [.29, .32], [.29, .68]], lin(t.s.n % 2 ? 0x9aa1a4 : 0xb23a2c), { n: 12, top: false }); T.turn(t.x, y + .68, t.z, [[.42, 0], [.43, .03], [.42, .04]], STEEL, { n: 14 }); t.seats.forEach(([a, b], i) => stool(T, [t.x + a, y, t.z + b], t.s.n + i)); T.turn(t.x + .1, y + .72, t.z - .05, [[.1, 0], [.15, .04]], DARK, { n: 10, top: false }); disc(T, t.s.kind === 'jok' ? 'trotters' : 'gopchang', t.x + .1, y + .75, t.z - .05, .13, .25); T.turn(t.x - .2, y + .72, t.z + .12, [[.03, 0], [.03, .15], [.013, .2], [.013, .24]], lin(0x2f6b3a), { n: 7 }); for (const [a, b] of [[-.1, .25], [.22, .2]]) T.turn(t.x + a, y + .72, t.z + b, [[.022, 0], [.027, .06]], WHITE, { n: 6, top: false }); }
}
