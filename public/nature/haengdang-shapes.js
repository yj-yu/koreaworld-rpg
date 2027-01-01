// What only 라체르보 푸르지오 써밋 (Haengdang 7) has: gates of dark bronze, retaining walls with a glass rail, mouths of the garage, slides in orange, the yellow roof
//   of the small play area, dark curved shelters, white balloons. After aerial and road views of 2025 and 2026 (scripts/haengdang-estate/ground.py); sizes and details are estimates.
import { hash, tint, UNWORN } from './kit.js';
import { REACH as COMMON, SHAPES as SHARED, builder, circle, ringSlab, season, two } from './imun-shapes.js';
const { abs, atan2, cos, hypot, max, min, PI, round, sin } = Math;
const BRONZE = [.40, .34, .28], CLAD = [.66, .62, .55], COPE = [.60, .595, .57], IRON = [.17, .175, .18], GLASS = [.64, .72, .74], STEEL = [.70, .72, .73], WARM = [1, .88, .66], DARK = [.07, .075, .08], ORANGE = [.90, .45, .13], RED = [.72, .16, .13], YELLOW = [.93, .71, .20], WHITE = [.88, .88, .86], GOLD = [.84, .66, .34], TIMBER = [.50, .37, .25];
export { season };
export const REACH = { ...COMMON, portal: 18, mouth: 4, slides: 11, petal: 4, shelter: 4.4, puffs: 3, bays: 15, tree: 5 };

// the wall of the round court: white and broad, planted on top. It covers the metre in which the ground falls
function rim(K, s) {
  const { f, n } = K, l = s.size[0], lane = hypot(K.x - 5217.6, K.z - 1060.5) < 18.6, N = max(1, round(l / 2.4)), b = l / N, P = [-l / 2, 0, l / 2].map(x => [K.g(x, -2.6), K.g(x, 2.6)]), d = P.reduce((v, p) => v + p[0] - p[1], 0), e = d > 0 ? 1 : -1, back = lane ? .5 : .8, W = lane ? 2.1 : 3.4, z = e * (W / 2 - back);
  for (let i = 0; i < N; i++) {
    const x = -l / 2 + (i + .5) * b, p = K.g(x, -2.6), q = K.g(x, 2.6), top = max(p, q) + .42, low = min(p, q) - .4, c = tint(WHITE, .95 + hash(s.seed, i) * .05);
    f.box(x, low, z, b + .5, top - low, W, c, { top: [.16, .21, .10] }); for (const k of [-1, 1]) n.box(x, top - .02, z + k * (W / 2 - .09), b + .5, .1, .2, WHITE); n.box(x - b / 2, low, z + e * W / 2, .02, top - low - .05, .03, tint(WHITE, .7));
    for (let k = 0; k < 3; k++) f.rock(x + (k - 1) * b / 3, top + .05, z + (hash(s.seed, i * 3 + k) - .5) * (W - 1.3), .5, .34 + hash(k, i) * .16, .46, tint([.20, .27, .12], .85 + hash(i, k) * .4), { rough: .3, sunk: 0, sides: 6, rows: 3 });
    for (let k = 0; k < W; k += 1.2) for (const u of [-.25, .25]) K.block(x + b * u, z + e * (min(k + .6, W - .6) - W / 2), .62, top + .2);
  }
}

const SHAPES = {
  ...SHARED,
  // a dark frame over the way in: two piers, a deep roof with slats under it, the number of the gate on the front
  *portal(K, s, { text }) {
    const { f, n } = K, [L, D, no] = s.size, w = L / 2, d = D / 2, y = max(K.g(-w, 0), K.g(w, 0), K.g(0, d), K.g(0, -d)) + 4.7, t = 1.15;
    f.box(0, y + .12, 0, L, t, D, BRONZE, { bottom: true }); n.box(0, y + t * .55, 0, L + .03, .04, D + .03, GOLD);
    for (let i = 0, k = round(L / .9); i < k; i++) { n.box(-w + (i + .5) * L / k, y - .02, 0, .12, .16, D - .5, tint(BRONZE, i % 2 ? 1.5 : 1.3), { bottom: true }); if (i % 12 === 11) yield; }
    f.mark(0, .8); for (const e of [-.5, .5]) f.box(0, y - .04, e * D * .55, L - 3, .03, .14, WARM, { bottom: true }); f.mark(0, UNWORN);
    for (const e of [-1, 1]) { const x = e * (w - .55), g = min(K.g(x, -d), K.g(x, d)) - .3; f.box(x, g, 0, 1.1, y + .15 - g, D - .6, tint(BRONZE, 1.12)); for (let h = .8; h < y; h += .8) n.box(x, h, 0, 1.12, .015, D - .58, tint(BRONZE, .6)); for (let q = -d + .8; q < d; q += 1.1) K.block(x, q, .7, y); }
    for (const k of [1, -1]) { const p = K.w(-w * .55, k * (d + .03)); text('GATE ' + no, p[0], p[1], sin(K.yaw) * k, cos(K.yaw) * k, 2.2, K.y + y + .42, .56, GOLD); }
    // booth and barriers between the lanes
    const g = K.g(0, 0); f.box(0, g - .1, 0, 1.5, .25, 5, COPE); f.box(0, g + .1, 0, 1.3, 2.6, 2.2, BRONZE); n.mark(0, .3); n.box(0, g + 1.1, 0, 1.32, 1.1, 1.9, [.40, .47, .49]); n.mark(0, UNWORN); K.block(0, -.7, .7, 3); K.block(0, .7, .7, 3);
    for (const e of [-1, 1]) { const x = e * .6, z = e * 2.1, q = K.g(x, z); n.box(x, q, z, .3, 1.05, .3, WHITE, { top: IRON }); n.bar([x, q + .9, z], [x + e * 3.4, q + .94, z], .045, .035, 6, WHITE, 1); for (let k = 0; k < 4; k++) n.bar([x + e * (.6 + k * .8), q + .91, z], [x + e * (.95 + k * .8), q + .915, z], .05, .05, 6, RED); K.block(x, z, .25, 1); }
  },
  // stands on the upper edge of a step in the ground, its face to the lower side: stone with a coping and a glass rail. Without a step only the rail is left
  wall(K, s) {
    if (hypot(K.x - 5217.6, K.z - 1060.5) < 24) return rim(K, s);
    const { f, n } = K, l = s.size[0], N = max(1, round(l / 2.4)), b = l / N; let last = null;
    for (let i = 0; i <= N; i++) {
      const x = -l / 2 + i * b, p = K.g(x, -1.5), q = K.g(x, 1.5), e = q < p ? 1 : -1, hi = max(p, q), lo = min(p, q), at = { x, e, hi, lo }; n.box(x, hi, e * .95, .05, 1.16, .05, STEEL);
      if (last) {
        const m = (last.x + x) / 2, top = max(last.hi, hi), low = min(last.lo, lo), step = top - low > .35, z = e * .55; f.box(m, low - .4, z, b + .16, top - low + .5, 1.2, step ? tint(CLAD, .96 + hash(s.seed, i) * .08) : COPE, { top: COPE });
        if (step) for (let h = low + .55; h < top - .2; h += .55) n.box(m, h, z, b + .17, .014, 1.21, tint(CLAD, .68));
        two(n, [last.x, last.hi + .2, e * .95], [x, hi + .2, e * .95], [x, hi + 1.08, e * .95], [last.x, last.hi + 1.08, e * .95], GLASS); n.bar([last.x, last.hi + 1.14, e * .95], [x, hi + 1.14, e * .95], .03, .03, 5, STEEL);
        for (const u of [.25, .75]) K.block(last.x + b * u, e * .62, .62, top + 1.1);
      }
      last = at;
    }
  },
  // the dark mouth of the garage in the wall behind it, with a lit sign over it
  mouth(K, s) {
    const { f, n } = K, w = s.size[0] / 2, g = min(K.g(-w, 0), K.g(w, 0)) - .05, h = 2.55; f.quad([-w, g, .02], [w, g, .02], [w, g + h, .02], [-w, g + h, .02], DARK);
    for (const e of [-1, 1]) { f.box(e * (w + .15), g, .12, .3, h + .3, .5, BRONZE); K.block(e * (w + .15), .1, .3, 3); } f.box(0, g + h, .12, w * 2 + .6, .5, .5, BRONZE, { bottom: true });
    for (const e of [-1, 1]) { n.mark(0, .45); n.box(e * w * .5, g + h - .22, .1, 1.6, .18, .05, [.80, .67, .18]); n.mark(0, UNWORN); } n.box(0, g, .5, .3, .9, .3, [.80, .67, .18]); for (const e of [-.5, 0, .5]) K.block(e * w, -.2, 1.1, 3);
  },
  // troughs of orange that wind down from a red tower over the green rubber, and a long straight one
  *slides(K) {
    const { f, n } = K, TR = [[[1.2, -.4, 2.6], [-.9, .9, 2.2], [-2.6, .5, 1.75], [-3.3, -1.4, 1.3], [-4.6, -3.4, .95], [-4.4, -6.4, .65], [-2.7, -8.6, .45], [-.8, -7.4, .3], [-.2, -4.8, .15]], [[1.6, .4, 2.4], [2.6, 2, 1.9], [4.3, 2.3, 1.4], [5.2, 3.8, .95], [4.6, 5.6, .5], [3.2, 6.6, .2]], [[8.7, -2.6, 1.7], [8.9, 1, 1.15], [9.3, 5, .6], [9.8, 9.4, .15]]];
    for (const L of TR) {
      const P = []; for (let i = 0; i + 1 < L.length; i++) for (let k = 0; k < 3; k++) P.push(L[i].map((v, j) => v + (L[i + 1][j] - v) * k / 3)); P.push(L.at(-1)); const R = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1; return { p, nx: -(b[1] - a[1]) / d, nz: (b[0] - a[0]) / d }; }), g0 = K.g(0, 0), Q = (r, u, h) => [r.p[0] + r.nx * u, g0 + r.p[2] + h, r.p[1] + r.nz * u];
      for (let i = 0; i + 1 < R.length; i++) { const a = R[i], b = R[i + 1]; two(f, Q(a, -.45, 0), Q(b, -.45, 0), Q(b, .45, 0), Q(a, .45, 0), ORANGE); for (const e of [-1, 1]) two(f, Q(a, e * .45, 0), Q(b, e * .45, 0), Q(b, e * .6, .42), Q(a, e * .6, .42), tint(ORANGE, e > 0 ? .92 : 1.05)); if (i % 3 === 1 && a.p[2] > .4) n.bar([a.p[0], g0 - .1, a.p[1]], [a.p[0], g0 + a.p[2], a.p[1]], .06, .06, 6, STEEL); if (i % 2) K.block(a.p[0], a.p[1], .5, a.p[2] + .3); }
      yield;
    }
    const g = K.g(1.3, -.7), O = circle(14, 1.25).map(([x, z]) => [x + 1.3, z - .7]); f.slab(O, g + 2.5, g + 2.62, TIMBER); O.forEach(([x, z], i) => { const [u, v] = O[(i + 1) % 14]; if (i % 5 > 1) two(f, [x, g + 2.6, z], [u, g + 2.6, v], [u, g + 3.55, v], [x, g + 3.55, z], RED); if (i % 2) f.bar([x, g - .1, z], [x, g + 4.3, z], .05, .05, 6, RED); f.tri([u, g + 4.3, v], [x, g + 4.3, z], [1.3, g + 5.5, -.7], tint(RED, i % 2 ? 1.1 : .95)); });
    for (let i = 0; i < 8; i++) n.bar([-.1, g + .3 + i * .3, -.9], [-.1, g + .3 + i * .3, -.3], .025, .025, 5, STEEL); K.block(1.3, -.7, 1.1, 2.6);
    for (let i = 0; i < 7; i++) { const P = k => [1.6 + k * .32, g + 3.1 - k * .38, -1.7 - k * .95]; f.bar(P(i), P(i + 1), .48, .48, 10, i % 2 ? WHITE : RED, i === 6 ? 1 : 0); } for (const k of [2, 4, 6]) K.block(1.6 + k * .32, -1.7 - k * .95, .5, 2.6 - k * .3);
    for (const [x, z, c] of [[9.9, -1, 0], [9.9, 2.4, 1], [7.4, .6, 0]]) { n.bar([x, K.g(x, z) - .1, z - .7], [x, K.g(x, z) + .9, z - .7], .03, .03, 6, WHITE); n.bar([x, K.g(x, z) - .1, z + .7], [x, K.g(x, z) + .9, z + .7], .03, .03, 6, WHITE); n.bar([x, K.g(x, z) + .9, z - .7], [x, K.g(x, z) + .9, z + .7], .03, .03, 6, c ? RED : WHITE); K.block(x, z, .4, .9); }
  },
  // a wide petal of yellow on one bent mast, ropes and steps below
  petal(K, s) {
    const { f, n } = K, g = K.g(0, 0), O = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * PI, k = 3.2 * (1 + .1 * cos(a * 2 + .6) - .16 * max(0, cos(a + 1.2)) ** 8); return [cos(a) * k, sin(a) * k]; }), I = O.map(([a, b]) => [a * .06, b * .06]), Y = ([a, b]) => g + 3.25 + .035 * (a * a + b * b);
    for (let i = 0; i < 28; i++) { const j = (i + 1) % 28, p = (q, h) => [q[0], Y(q) + h, q[1]]; f.quad(p(I[i], .1), p(I[j], .1), p(O[j], .1), p(O[i], .1), YELLOW); f.quad(p(O[i], 0), p(O[j], 0), p(I[j], 0), p(I[i], 0), tint(YELLOW, .9)); f.quad(p(O[i], .1), p(O[j], .1), p(O[j], 0), p(O[i], 0), tint(YELLOW, .96)); }
    f.bar([0, g - .1, 0], [0, g + 3.3, 0], .13, .09, 10, WHITE); K.block(0, 0, .2, 3.3); const C = circle(10, 1.9); C.forEach(([x, z], i) => { const [u, v] = C[(i + 1) % 10], h = .25 + .2 * (i % 3); f.box(x, K.g(x, z) - .1, z, .5, h + .1, .5, [ORANGE, WHITE, [.24, .50, .55]][i % 3]); if (i % 2) n.bar([x, K.g(x, z) + h, z], [0, g + 2.9, 0], .014, .014, 4, IRON); n.bar([x, K.g(x, z) + h, z], [u, K.g(u, v) + .25 + .2 * ((i + 1) % 10 % 3), v], .014, .014, 4, IRON); K.block(x, z, .3, h); });
  },
  // half a ring of black steel on slim posts over a round bench
  shelter(K) {
    const { f, n } = K, N = 18, span = 1.35 * PI, R = r => Array.from({ length: N + 1 }, (_, i) => { const a = -span / 2 + span * i / N - PI / 2; return [cos(a) * r, sin(a) * r]; }), O = R(3.7), I = R(1.9), B = R(3), C = R(2.5), top = max(...[0, 9, 18].map(i => K.g(...B[i]))) + 2.75, p = (q, y) => [q[0], y, q[1]];
    for (let i = 0; i < N; i++) { const [a, b, c, d] = [O[i], O[i + 1], I[i + 1], I[i]]; f.quad(p(d, top + .16), p(c, top + .16), p(b, top + .16), p(a, top + .16), IRON); f.quad(p(a, top), p(b, top), p(c, top), p(d, top), TIMBER); f.quad(p(a, top + .16), p(b, top + .16), p(b, top), p(a, top), IRON); f.quad(p(d, top), p(c, top), p(c, top + .16), p(d, top + .16), IRON);
      const g = K.g(...B[i]); n.quad(p(C[i], g + .45), p(C[i + 1], g + .45), p(B[i + 1], g + .45), p(B[i], g + .45), TIMBER); n.quad(p(B[i], g + .45), p(B[i + 1], g + .45), p(B[i + 1], g), p(B[i], g), COPE); n.quad(p(C[i + 1], g + .45), p(C[i], g + .45), p(C[i], g), p(C[i + 1], g), COPE); if (i % 2) K.block((B[i][0] + C[i][0]) / 2, (B[i][1] + C[i][1]) / 2, .32, .45);
      if (i % 3 === 0) { f.bar(p(O[i].map(v => v * .95), K.g(...O[i]) - .1), p(O[i].map(v => v * .95), top + .02), .045, .045, 6, IRON); K.block(O[i][0] * .95, O[i][1] * .95, .1, top); } }
    for (const i of [0, N]) two(f, p(O[i], top), p(I[i], top), p(I[i], top + .16), p(O[i], top + .16), IRON); n.mark(0, .7); for (const i of [4, 9, 14]) { const [x, z] = B[i]; n.box(x * .95, top - .03, z * .95, .5, .025, .12, WARM, { bottom: true, yaw: -atan2(z, x) + PI / 2 }); } n.mark(0, UNWORN);
  },
  // white balls that lean on one another like balloons
  puffs(K, s) { const { f } = K; for (const [x, z, r, y] of [[0, 0, 1.05, .9], [1.35, .3, .7, .6], [-1.1, .6, .6, .5], [.5, .1, .62, 2.15], [-.45, -.1, .46, 2.3]]) { f.rock(x, K.g(x, z) + y, z, r, r, r, tint(WHITE, 1.04), { rough: 0, sunk: 0, sides: 14, rows: 5, smooth: true }); K.block(x, z, r * .9, y + r); } },
  // white lines of a small car park, a row on either side
  bays(K, s) { const { n } = K, k = s.size[0], W = 2.5, line = (ax, az, bx, bz, h = .06) => { const l = hypot(bx - ax, bz - az), m = max(1, round(l / 2)), px = -(bz - az) / l * h, pz = (bx - ax) / l * h, g = (x, z) => [x, K.g(x, z) + .022, z]; for (let i = 0; i < m; i++) { const q = t => [ax + (bx - ax) * t, az + (bz - az) * t], [x, z] = q(i / m), [u, v] = q((i + 1) / m); n.quad(g(x - px, z - pz), g(x + px, z + pz), g(u + px, v + pz), g(u - px, v - pz), [.82, .82, .80]); } }; n.mark(1, UNWORN); for (const e of [-1, 1]) for (let i = 0; i <= k; i++) line(-k * W / 2 + i * W, e * 8, -k * W / 2 + i * W, e * 13); n.mark(0, UNWORN); },
  // the wide tree on the lawn island of the court
  tree(K, s, { crown }) { crown('zelk', K.x, K.y - .05, K.z, 8.5, 1.1, s.seed % 6, 0, 0); K.block(0, 0, .35, 4); },
};
export const build = builder(SHAPES);
export const KINDS = Object.keys(SHAPES);
