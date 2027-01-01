// What stands on the ground of the new estates of Imun and Hwigyeong: roofs of the two tea pavilions, gates, garage entrances, play and exercise pieces, falls and stones,
//   lamps and benches. Places and outlines after aerial and street level pictures of July 2026, heights and details are estimates. Drawn by the shared mesh of kit.js.
import { hash, mix, tint, UNWORN } from './kit.js';
import { AT } from './forestpath-shapes.js';
import { GYM, GYMS, SETS, frame, rider, structure, swings } from './play-parks.js';
const { abs, atan2, cos, floor, hypot, max, min, PI, round, sin } = Math;
const WHITE = [.86, .86, .84], STONE = [.60, .595, .57], GRANITE = [.52, .52, .51], BRONZE = [.36, .30, .245], IRON = [.17, .175, .18], GLASS = [.64, .72, .74], DARK = [.10, .11, .12], TIMBER = [.50, .37, .25], WARM = [1, .88, .66], PANE = [.30, .36, .39];
const ROCK = [[.47, .455, .43], [.55, .53, .49], [.40, .395, .385], [.52, .47, .40]];
/** metres from the middle of a thing to its edge */
export const REACH = { pad: 7, tea: 22, ring: 6, frame: 11, cloud: 7, gate: 17, glass: 13, mound: 5, climb: 5, tower: 5, dome: 4, star: 5, toy: 3, swing: 3, gym: 5, goal: 3, spring: 1, pergola: 24, steps: 10, crystal: 3, jet: 2, hut: 3, cascade: 9, boulders: 14, canopy: 21, hall: 16, planter: 4, drum: 5, water: 6, lamp: 1, bench: 1.5 };
const two = (S, a, b, c, d, col) => { S.quad(a, b, c, d, col); S.quad(d, c, b, a, tint(col, .82)); };
const circle = (n, r, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 2 * PI; return [cos(a) * r, sin(a) * r]; });
// slab with a hole or not: outlines of the same length seen from above
function ringSlab(f, O, I, y0, y1, col, under) {
  const n = O.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [a, b, c, d] = [O[i], O[j], I[j], I[i]], p = (q, y) => [q[0], y, q[1]];
    f.quad(p(d, y1), p(c, y1), p(b, y1), p(a, y1), col); f.quad(p(a, y0), p(b, y0), p(c, y0), p(d, y0), under);
    f.quad(p(a, y1), p(b, y1), p(b, y0), p(a, y0), tint(col, .96)); f.quad(p(d, y0), p(c, y0), p(c, y1), p(d, y1), tint(col, .9));
  }
}
// a line through points [x, z, width] as finer points with the same bends
export function curve(L, n = 3) {
  const at = i => L[max(0, min(L.length - 1, i))], out = [];
  for (let i = 0; i + 1 < L.length; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  out.push(L.at(-1)); return out;
}
const TEA = { 1: [[7300, -3754, 2], [7305, -3753, 2.5], [7310, -3752, 4], [7316, -3755, 5.5], [7320, -3761, 6], [7324, -3761.5, 5], [7326, -3758, 5], [7325, -3752, 5.5], [7327, -3746, 5.5], [7332, -3745, 6], [7336, -3750, 6.5], [7335, -3757, 7], [7332.5, -3763, 3.5]],
  2: [[7262, -3612, 3], [7263, -3618, 6], [7268, -3621, 5.5], [7272, -3619, 4], [7270, -3613, 4.5], [7269, -3608, 5], [7274, -3607, 5], [7279, -3611, 5], [7284, -3613, 4], [7286, -3608, 3], [7287, -3604, 2]] };
const PLAY = [SETS[2], SETS[3], SETS[4], SETS[5]].map(C => ({ ...C, post: [.80, .80, .78] }));
// one deck higher than a man, seen over the hedges, with a tube down
const TOWER = { d: [[-.9, 0, 2.4, 1], [.9, 0, 1.5, 0], [.9, 1.2, 1.5, 1]], l: [], p: [[0, 3, 'tube'], [1, 1, 'stairs'], [1, 2, 'net'], [2, 0, 'slide'], [0, 0, 'wall']] };
const lump = (S, x, y, z, r, seed, flatness = .7) => S.skin('stone').rock(x, y, z, r, r * flatness, r * (.75 + hash(seed, 3) * .4), tint(ROCK[floor(hash(seed, 1) * 4)], .88 + hash(seed, 2) * .24), { seed, rough: .3, sunk: .35, sides: 8, rows: 3, smooth: true }).skin();

const SHAPES = {
  // yellow frame with hatching: ground kept free for a fire engine
  pad(K, s) {
    const { n } = K, w = 5.6, d = 2.7, Y = [.80, .66, .16], g = (x, z) => [x, K.g(x, z) + .022, z]; n.mark(1, UNWORN);
    const strip = (ax, az, bx, bz, h) => { const l = hypot(bx - ax, bz - az), k = max(1, round(l / 2.5)), px = -(bz - az) / l * h, pz = (bx - ax) / l * h; for (let i = 0; i < k; i++) { const p = t => [ax + (bx - ax) * t, az + (bz - az) * t], [x, z] = p(i / k), [u, v] = p((i + 1) / k); n.quad(g(x - px, z - pz), g(x + px, z + pz), g(u + px, v + pz), g(u - px, v - pz), Y); } };
    for (const e of [-1, 1]) { strip(-w, e * d, w, e * d, .08); strip(e * w, -d, e * w, d, .08); }
    for (let c = -w - d + 1.4; c < w + d; c += 1.4) { const x0 = max(-w, c - d), x1 = min(w, c + d); if (x1 - x0 > .3) strip(x0, x0 - c, x1, x1 - c, .05); }
    n.mark(0, UNWORN);
  },
  // the tea house: a white roof that winds like a stream over glass rooms and open seats
  *tea(K, s, { env, solid }) {
    const { f, n } = K, V = TEA[s.size[0]], L = curve(V), y0 = V.reduce((m, [x, z]) => max(m, env.H(x, z)), -1e9) + .14, Y = y0 + 3.05, T = Y + .42;
    f.at(0, 0, 0); n.at(0, 0, 0);
    const side = L.map(([x, z, w], i) => { const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; return { x, z, nx, nz, w: w / 2 }; });
    const at = (p, e, y, k = 1) => [p.x + p.nx * p.w * e * k, y, p.z + p.nz * p.w * e * k], up = [0, 1, 0];
    for (let i = 0; i + 1 < side.length; i++) {
      const a = side[i], b = side[i + 1];
      f.quad(at(a, -1, T, .93), at(a, 1, T, .93), at(b, 1, T, .93), at(b, -1, T, .93), WHITE, [up, up, up, up]);
      f.quad(at(b, -1, Y), at(b, 1, Y), at(a, 1, Y), at(a, -1, Y), TIMBER); f.quad(at(b, -1, Y), at(b, 1, Y), at(a, 1, Y), at(a, -1, Y), TIMBER);
      for (const e of [-1, 1]) { const p = e * a.nx, q = e * a.nz, u = e * b.nx, v = e * b.nz, N = [[p, .3, q], [u, .3, v], [u, .5, v], [p, .5, q]], Q = [at(a, e, Y), at(b, e, Y), at(b, e, T, .93), at(a, e, T, .93)]; e > 0 ? f.quad(...[1, 0, 3, 2].map(j => Q[j]), WHITE, [1, 0, 3, 2].map(j => N[j])) : f.quad(...Q, WHITE, N); }
      if (i % 3 === 1) for (const e of [-1, 1]) { const p = at(a, e, 0, .72), h = env.H(p[0], p[2]) + .1; f.bar([p[0], h, p[2]], [p[0], Y, p[2]], .055, .055, 6, WHITE); solid(p[0], p[2], .12, Y); }
      if (i % 2) { n.mark(0, .85); const p = at(a, 0, Y - .01), r = .09; n.quad([p[0] - r, p[1], p[2] - r], [p[0] + r, p[1], p[2] - r], [p[0] + r, p[1], p[2] + r], [p[0] - r, p[1], p[2] + r], WARM); n.mark(0, UNWORN); }
      if (i % 6 === 5) yield;
    }
    // the glazed room under the widest bend, a counter and stools under the next
    const m = side.reduce((p, q) => q.w > p.w ? q : p), h = env.H(m.x, m.z) + .13, r = m.w * .62, C = circle(12, r); f.at(m.x, h, m.z); n.at(m.x, h, m.z);
    C.forEach(([a, b], i) => { const [c, d] = C[(i + 1) % 12]; if (i === 3) return; f.quad([c, .12, d], [a, .12, b], [a, 2.6, b], [c, 2.6, d], PANE); f.mark(0, .12); f.quad([c, 2.6, d], [a, 2.6, b], [a, Y - h, b], [c, Y - h, d], mix(WHITE, WARM, .5)); f.mark(0, UNWORN); f.bar([a, -.1, b], [a, Y - h, b], .035, .035, 4, IRON); });
    for (const [a, b] of C) solid(m.x + a * .8, m.z + b * .8, .5, h + 3);
    yield;
    for (let k = 0, i = 2; i < side.length; i += 5, k++) { const p = side[i]; if (hypot(p.x - m.x, p.z - m.z) < r + 2) continue; const g = env.H(p.x, p.z) + .135; n.at(p.x, g, p.z, k); n.bar([0, 0, 0], [0, .7, 0], .05, .05, 6, IRON); n.bar([0, .7, 0], [0, .74, 0], .42, .42, 10, TIMBER, 1); for (const e of [0, 2.1, 4.2]) { n.box(cos(e) * .8, .42, sin(e) * .8, .42, .05, .42, WHITE, { bottom: true, yaw: -e }); n.box(cos(e) * .98, .47, sin(e) * .98, .05, .4, .4, WHITE, { yaw: -e }); for (const q of [-.15, .15]) n.bar([cos(e) * .8 + q, 0, sin(e) * .8 + q], [cos(e) * .8 + q, .42, sin(e) * .8 + q], .014, .014, 3, IRON); } solid(p.x, p.z, .55, g + .75); }
  },
  ring(K, s) { const { f, n } = K, [r, q] = s.size, O = circle(24, r), I = circle(24, q), top = 2.9; ringSlab(f, O, I, top - .2, top, WHITE, TIMBER); for (const [a, b] of circle(6, (r + q) / 2)) { f.bar([a, K.g(a, b) - .1, b], [a, top - .2, b], .06, .06, 6, BRONZE); K.block(a, b, .12, top); } for (const [a, b] of circle(8, (r + q) / 2, .2)) { n.box(a, .40, b, 1.4, .06, .42, TIMBER, { bottom: true, yaw: -atan2(b, a) + PI / 2 }); n.box(a, 0, b, .9, .4, .3, STONE, { yaw: -atan2(b, a) + PI / 2 }); K.block(a, b, .4, .5); } },
  frame(K, s) {
    const { f, n } = K, [w, d, a, b] = s.size.map(v => v / 2), top = 3.1, R = (x, z) => [[x, z], [-x, z], [-x, -z], [x, -z]]; ringSlab(f, R(w, d), R(a, b), top - .3, top, WHITE, TIMBER);
    for (const x of [-1, 1]) for (let i = 0; i < 4; i++) { const u = x * (w - .5), v = -d + .5 + i * (2 * d - 1) / 3; f.box(u, K.g(u, v) - .1, v, .16, top - .2 - K.g(u, v), .16, BRONZE); K.block(u, v, .16, top); }
    for (const x of [-1, 1]) for (let i = 0; i < 3; i++) { const u = x * (w + a) / 2, v = (i - 1) * 4.6; n.box(u, K.g(u, v), v, .5, .42, 1.9, STONE, { top: TIMBER }); K.block(u, v, .5, .45); K.block(u, v + .6, .4, .45); K.block(u, v - .6, .4, .45); }
  },
  cloud(K) { // three soft lobes of white over slim posts
    const { f, n } = K, P = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * PI, k = 1 + .13 * cos(a * 5 + 1); return [cos(a) * 6.3 * k, sin(a) * 2.9 * k]; }), I = P.map(([a, b]) => [a * .05, b * .05]); ringSlab(f, P, I, 2.75, 3.0, WHITE, tint(WHITE, .95));
    for (const [a, b] of [[-4, -1], [-3.4, 1.2], [0, -1.4], [.6, 1.3], [3.8, -1.1], [4.2, 1]]) { f.bar([a, K.g(a, b) - .1, b], [a, 2.76, b], .05, .05, 6, WHITE); K.block(a, b, .1, 2.8); }
    for (const e of [-2.4, 0, 2.4]) { n.box(e, K.g(e, 0), 0, 1.6, .43, .5, TIMBER); K.block(e, 0, .6, .45); }
  },
  // the gate over an entrance: two stone clad piers and a slender roof with a lit soffit. A car lane needs 4.5 m
  gate(K, s, { text }) {
    const { f, n } = K, [L, D] = s.size, w = L / 2, big = L > 20, G = [-w, 0, w].map(x => K.g(x, 0)), y = max(...G) + (big ? 5.1 : 3.4), t = big ? .75 : .4, d = D / 2, CLAD = s.estate === 1 ? [.70, .665, .60] : [.56, .555, .54];
    f.box(0, y, 0, L, t, D, WHITE, { bottom: true }); n.box(0, y + t * .32, 0, L + .03, .05, D + .03, BRONZE); f.mark(0, .8); f.box(0, y - .03, 0, L - 2.4, .03, .22, WARM, { bottom: true }); f.mark(0, UNWORN);
    const piers = big ? [-w + 1.1, w - 1.1, L > 28 ? -w * .28 : null].filter(v => v !== null) : [-w + .35, w - .35];
    for (const x of piers) { const wide = big ? 2 : .7, dd = D * .72, g = K.g(x, 0) - .3; f.box(x, g, 0, wide, y - g, dd, CLAD); for (let h = .6; h < y; h += .9) n.box(x, h, 0, wide + .01, .015, dd + .01, tint(CLAD, .6)); for (const e of [-.3, .3]) for (const q of [-.3, .3]) K.block(x + e * wide, q * dd, .45, y); }
    if (big) { const x = piers[1]; n.box(x - 1.01, 1.4, 0, .02, 1.9, 1.1, IRON); n.mark(0, .5); n.box(x - 1.03, 1.5, 0, .02, 1.7, .9, [.72, .78, .80]); n.mark(0, UNWORN);
      const c = K.w(w * .36, d + .02), e = K.w(w * .36, -d - .02), name = { 1: '래미안 라그란데', 3: '휘경자이 디센시아' }[s.estate]; if (name) for (const [p, k] of [[c, 1], [e, -1]]) text(name, p[0], p[1], sin(K.yaw) * k, cos(K.yaw) * k, 2.4, K.y + y + .2, .42, BRONZE); }
  },
  // way down to the garage under a glazed roof
  *glass(K, s) {
    const { f, n } = K, [L, W] = s.size, l = L / 2, w = W / 2, N = round(L / 3), top = x => max(K.g(x, -w), K.g(x, w)) + 3; let last = null;
    for (let i = 0; i <= N; i++) {
      const x = -l + L * i / N, P = [-1, -.5, 0, .5, 1].map(e => [x, top(x) + .55 * (1 - e * e), e * w]);
      for (const e of [-1, 1]) f.bar([x, K.g(x, e * w) - .1, e * w], [x, P[0][1], e * w], .055, .055, 4, IRON);
      for (let k = 0; k < 4; k++) { n.bar(P[k], P[k + 1], .045, .045, 4, IRON); if (last) { f.quad(last[k], last[k + 1], P[k + 1], P[k], GLASS); f.quad(P[k], P[k + 1], last[k + 1], last[k], [.66, .70, .70]); } }
      if (last) for (const e of [-1, 1]) { const z = e * w, a = [last[0][0], K.g(last[0][0], z), z], b = [x, K.g(x, z), z], h = (p, y) => [p[0], p[1] + y, p[2]], lo = [h(a, -.15), h(b, -.15), h(b, .9), h(a, .9)], hi = [h(a, .9), h(b, .9), [b[0], P[0][1], z], [a[0], last[0][1], z]]; two(f, ...lo, STONE); two(f, ...hi, tint(GLASS, .85)); K.block((a[0] + x) / 2, z, .5, 3); K.block(a[0], z, .5, 3); for (const k of [.33, .67]) { const u = a[0] + (x - a[0]) * k, h0 = a[1] + (b[1] - a[1]) * k; n.bar([u, h0 + .9, z], [u, last[0][1] + (P[0][1] - last[0][1]) * k, z], .025, .025, 4, IRON); } n.bar([a[0], a[1] + .9, z], [b[0], b[1] + .9, z], .035, .035, 4, IRON); n.bar([a[0], a[1] + 2, z], [b[0], b[1] + 2, z], .02, .02, 4, IRON); }
      last = P; if (i % 3 === 2) yield;
    }
    // the lower end is dark: the ramp goes under the houses. In the first estate the way of the map runs through, from one garage to the other
    if (s.estate !== 1) { f.quad([l - .05, K.g(l, w) - .1, w], [l - .05, K.g(l, -w) - .1, -w], [l - .05, top(l), -w], [l - .05, top(l), w], DARK); f.quad([l + .05, K.g(l, -w) - .1, -w], [l + .05, K.g(l, w) - .1, w], [l + .05, top(l), w], [l + .05, top(l), -w], STONE); for (let z = -w + .5; z < w; z += 1.2) K.block(l, z, .6, 3); }
    n.mark(0, .7); for (let i = 1; i < N; i += 2) n.box(-l + L * i / N, top(-l + L * i / N) + .4, 0, 1.2, .05, .12, WARM, { bottom: true }); n.mark(0, UNWORN);
    n.box(-l, top(-l) - .35, 0, .12, .35, W, [.80, .67, .18]); for (let k = -w + .3; k < w; k += .9) n.box(-l - .065, top(-l) - .35, k, .01, .35, .4, DARK);
  },
  // a hill of rubber with a slide let into it and holds to climb
  mound(K, s) {
    const { f, n } = K, C = PLAY[s.estate % 4], r = 3.6, h = 1.45, a = mix(C.fl, [.80, .47, .24], .5), prof = [[1, 0], [.82, .3], [.55, .72], [.26, .94], [0, 1]], N = 16, P = (i, j) => { const t = i % N / N * 2 * PI, k = 1 + .08 * sin(t * 3); return [cos(t) * r * prof[j][0] * k, h * prof[j][1] - (j ? 0 : .1), sin(t) * r * prof[j][0] * k]; }, nn = (i, j) => { const t = i % N / N * 2 * PI, e = [.7, .75, .5, .25, 0][j]; return [cos(t) * e, Math.sqrt(1 - e * e), sin(t) * e]; };
    f.mark(1, UNWORN); for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const c = j % 2 ? tint(a, 1.1) : i % 8 < 4 ? a : mix(a, C.f2, .8); f.quad(P(i + 1, j), P(i, j), P(i, j + 1), P(i + 1, j + 1), c, [nn(i + 1, j), nn(i, j), nn(i, j + 1), nn(i + 1, j + 1)]); } f.mark(0, UNWORN);
    f.box(0, h - .1, 0, 1, .16, .9, STONE); for (const e of [-.42, .42]) { f.quad([e - .05, h + .22, .3], [e + .05, h + .22, .3], [e + .05, .28, 4], [e - .05, .28, 4], C.a); n.bar([e, h, .2], [e, h + .8, .2], .02, .02, 4, C.post); } f.quad([-.4, .2, 4], [.4, .2, 4], [.4, h + .07, .3], [-.4, h + .07, .3], [.66, .67, .67]);
    for (let i = 0; i < 14; i++) { const t = 3.5 + i * .17, k = .85 - (i % 3) * .2; n.rock(cos(t) * r * k, h * (1.15 - k), sin(t) * r * k, .11, .08, .11, [C.a, C.b, C.sl][i % 3], { sides: 5, rows: 1 }); }
    for (const [x, z] of [[0, 0], [1.4, 0], [-1.4, 0], [0, -1.4], [0, 1.2]]) K.block(x, z, 1, h * .9); K.block(0, 2.6, .45, .7);
  },
  *climb(K, s) { yield* structure(K, 0, 0, 0, s.seed % 4, PLAY[s.seed % 4], s.seed); },
  *tower(K, s) { yield* structure(K, 0, 0, 0, TOWER, PLAY[(s.seed + 1) % 4], s.seed); },
  dome(K, s) { // net of ropes over bent tubes
    const { f, n } = K, C = PLAY[(s.seed + 2) % 4], R = 2.5, P = (i, j) => { const a = (i + j * .5) / 8 * 2 * PI, e = j / 4 * PI / 2; return [cos(a) * cos(e) * R, sin(e) * R * .92, sin(a) * cos(e) * R]; };
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const a = P(i, j), b = P(i + 1, j), u = P(i, j + 1), v = P(i - 1, j + 1); f.bar(a, u, .028, .028, 4, C.a); if (j < 3) { f.bar(a, v, .028, .028, 4, C.b); n.bar(u, v, .02, .02, 3, C.sl); } if (!j) { n.bar(a, b, .02, .02, 3, C.sl); K.block(a[0], a[2], .25, 1.2); } }
  },
  star(K, s) { // a mast with a pyramid of climbing ropes
    const { f, n } = K, H = 4.2, C = PLAY[(s.seed + 1) % 4], F = circle(6, 3.6); f.bar([0, -.1, 0], [0, H, 0], .075, .06, 8, C.post, 1); n.rock(0, H, 0, .14, .14, .14, C.a, { rough: 0, sunk: .3, smooth: true }); K.block(0, 0, .3, H);
    F.forEach(([x, z], i) => { const [u, v] = F[(i + 1) % 6]; f.bar([x, K.g(x, z) - .05, z], [0, H - .1, 0], .016, .016, 3, C.net); n.box(x, K.g(x, z) - .05, z, .3, .12, .3, STONE); for (let k = 1; k < 7; k++) { const t = k / 8, y = .1 + (H - .2) * t, q = 1 - t; n.bar([x * q, y, z * q], [u * q, y, v * q], .011, .011, 3, C.net); } for (const w of [.35, .7]) n.bar([x * w, H * (1 - w), z * w], [0, H * (1 - w) * .8, 0], .011, .011, 3, C.net); K.block(x * .8, z * .8, .3, 1); });
  },
  *toy(K, s) { yield* structure(K, 0, 0, 0, 4, PLAY[s.seed % 4], s.seed); rider(K, 2.8, 1.2, .5, PLAY[s.seed % 4], hash(s.seed, 5)); },
  swing(K, s) { swings(K, 0, 0, 0, PLAY[s.seed % 4], s.seed, false); },
  *gym(K, s) { const c = GYM[2]; for (let i = 0; i < 4; i++) { GYMS[(s.seed + i * 3) % GYMS.length](frame(K, (i % 2 - .5) * 3, (floor(i / 2) - .5) * 2.6, hash(s.seed, i) * .2), c); yield; } },
  goal(K) { const { f, n } = K, c = [.24, .36, .52]; f.bar([0, -.1, 0], [0, 3.05, 0], .08, .07, 8, c); f.bar([0, 2.95, 0], [0, 3.1, .75], .05, .05, 6, c); f.box(0, 2.75, .8, 1.5, .95, .05, WHITE, { bottom: true }); const R = circle(10, .225); R.forEach(([a, b], i) => { const [u, v] = R[(i + 1) % 10]; n.bar([a, 3.0, 1.1 + b], [u, 3.0, 1.1 + v], .012, .012, 3, [.78, .34, .16]); n.bar([a, 3, 1.1 + b], [a * .6, 2.6, 1.1 + b * .6], .007, .007, 3, WHITE); }); n.box(0, 2.9, .83, .56, .42, .006, [.70, .28, .18]); n.box(0, 2.94, .834, .48, .34, .006, WHITE); K.block(0, 0, .15, 3); },
  spring(K, s) { rider(K, 0, 0, 0, PLAY[s.seed % 4], hash(s.seed, 1)); rider(K, 1.7, .5, .6, PLAY[s.seed % 4], hash(s.seed, 2)); },
  water(K, s) { // spouts and a tipping bucket, dry in the cold months
    const { f, n } = K, C = PLAY[3], wet = !look().cold; for (const [x, z, h, r] of [[-2, 0, 2.6, .95], [1.4, 1.2, 2.1, .75], [1.7, -1.6, 1.7, .6]]) { f.bar([x, -.1, z], [x, h, z], .08, .07, 8, C.post); f.rock(x, h, z, r, r * .4, r, [C.a, C.b, C.sl][round(h * 3) % 3], { rough: 0, sunk: .4, sides: 10, rows: 2, smooth: true }); K.block(x, z, .15, h); if (wet) for (const [a, b] of circle(9, r * .95)) n.bar([x + a, h - .05, z + b], [x + a * 1.06, .1, z + b * 1.06], .012, .02, 3, [.80, .86, .88]); }
  },
  jet(K) { const { n } = K, wet = !look().cold; for (let i = 0; i < 7; i++) { const [x, z] = i ? circle(6, 1.1)[i - 1] : [0, 0], h = i ? .8 : 1.7; n.bar([x, -.02, z], [x, .05, z], .08, .06, 6, IRON, 1); if (wet) { n.bar([x, 0, z], [x, h, z], .022, .05, 5, [.84, .89, .91]); n.rock(x, h, z, .09, .12, .09, [.88, .92, .93], { rough: .3, sides: 5, rows: 1 }); } } },
  pergola(K, s) {
    const { f, n } = K, [L, W] = s.size, l = L / 2, w = W / 2, N = round(L / 4.6), top = x => max(K.g(x, -w), K.g(x, w)) + 2.75; let a = null;
    for (let i = 0; i <= N; i++) { const x = -l + L * i / N, y = top(x); for (const e of [-1, 1]) { const z = e * (w - .3); f.box(x, K.g(x, z) - .1, z, .16, y - K.g(x, z) + .1, .16, IRON); K.block(x, z, .16, y); if (a) f.bar([a[0], a[1] + .1, z], [x, y + .1, z], .09, .09, 4, IRON); } f.box(x, y + .15, 0, .1, .16, W + .2, IRON, { bottom: true }); if (a) { for (let k = 1; k < 9; k++) { const t = k / 9; f.box(a[0] + (x - a[0]) * t, a[1] + (y - a[1]) * t + .2, 0, .06, .12, W + .5, TIMBER, { bottom: true }); } if (i % 2) { const m = (a[0] + x) / 2, z = w - .9; n.box(m, K.g(m, z) + .36, z, 2.2, .07, .46, TIMBER, { bottom: true }); for (const e of [-.9, .9]) n.box(m + e, K.g(m, z) - .05, z, .08, .42, .4, IRON); K.block(m, z, .8, .45); } } a = [x, y]; }
  },
  steps(K, s) { // seats of stone in half rings, looking at the plaza
    const { f } = K, r = s.size[0], N = 14; for (let k = 0; k < 4; k++) { const a = r - 3.6 + k * .9, b = a + .9, h = .1 + (k + 1) * .36, P = (t, q, y) => [cos(t) * q, y, sin(t) * q]; for (let i = 0; i < N; i++) { const t = -PI + i / N * PI, u = t + PI / N, c = tint(STONE, .96 + hash(i, k) * .08); f.quad(P(u, a, h), P(u, b, h), P(t, b, h), P(t, a, h), c); f.quad(P(u, a, h - .4), P(u, a, h), P(t, a, h), P(t, a, h - .4), tint(c, .82)); if (k === 3) f.quad(P(t, b, -.4), P(t, b, h), P(u, b, h), P(u, b, -.4), tint(c, .85)); if (i % 2) K.block(cos(t) * (a + .45), sin(t) * (a + .45), .7, h); } }
  },
  crystal(K) { const { f } = K, c = [.70, .74, .76]; for (const [x, z, h, r, q] of [[0, 0, 3.6, .75, 1], [.9, .5, 2.3, .55, .92], [-.8, .4, 1.8, .5, .84]]) { const A = circle(5, r, h), B = circle(5, r * .62, h + .3), t = [x + r * .3, h, z]; A.forEach(([a, b], i) => { const j = (i + 1) % 5, m = h * .72, k = tint(c, q * (.75 + .3 * hash(i, round(h)))); f.quad([x + A[j][0], -.1, z + A[j][1]], [x + a, -.1, z + b], [x + B[i][0], m, z + B[i][1]], [x + B[j][0], m, z + B[j][1]], k); f.tri([x + B[j][0], m, z + B[j][1]], [x + B[i][0], m, z + B[i][1]], t, tint(k, 1.1)); }); K.block(x, z, r, h); } f.box(0, -.2, 0, 3.4, .35, 2.6, STONE); },
  // stairs and lift up from the garage: a white box with a glazed front
  hut(K) {
    const { f, n } = K, g = min(K.g(-1.6, -1.6), K.g(1.6, 1.6), K.g(-1.6, 1.6), K.g(1.6, -1.6)) - .1; f.box(0, g, 0, 3.0, 2.85 - g, 3.0, [.80, .795, .77]); f.box(0, 2.85, .25, 3.5, .2, 3.9, WHITE, { bottom: true });
    f.mark(0, .16); f.quad([-1.2, .02, 1.515], [1.2, .02, 1.515], [1.2, 2.5, 1.515], [-1.2, 2.5, 1.515], [.40, .47, .49]); for (const e of [-1, 1]) { const a = [e * 1.515, .7, e * .9], b = [e * 1.515, .7, -e * .9]; f.quad(a, b, [b[0], 2.4, b[2]], [a[0], 2.4, a[2]], PANE); } f.mark(0, UNWORN);
    for (const x of [-1.2, -.6, 0, .6, 1.2]) n.box(x, 0, 1.53, .05, 2.5, .05, IRON); n.box(0, 2.1, 1.53, 2.4, .05, .05, IRON); n.box(.08, .9, 1.56, .03, .5, .04, WHITE); n.mark(0, .8); n.box(0, 2.82, 1.75, .9, .03, .12, WARM, { bottom: true }); n.mark(0, UNWORN); for (const x of [-.8, .8]) for (const z of [-.8, .8]) K.block(x, z, .8, 2.9);
  },
  wall(K, s) { const { f } = K, l = s.size[0], n = max(1, round(l / 3)); for (let i = 0; i < n; i++) { const x = (i + .5) / n * l - l / 2; f.box(x, K.g(x, 0) - .15, 0, l / n - .02, .58, .42, STONE, { top: tint(STONE, 1.08) }); K.block(x, 0, .35, .45); K.block(x + l / n / 2, 0, .3, .45); } },
  // the bank of the wood held by broken stone in two rows
  stones(K, s) { const { f } = K, l = s.size[0], n = round(l / 1.25); for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const k = s.seed * 50 + i * 2 + r, x = (i + .5 + r * .4) / n * l - l / 2, z = -r * .75; lump(f, x, K.g(x, z) + r * .5, z, .72 + hash(k, 7) * .22, k, .78); if (!r && i % 2) K.block(x, z - .3, .8, 1.2); } },
  *cascade(K, s) { // falls between piled rock into a shallow pool
    const { f, n } = K, l = s.size[0], cold = look().cold, N = 9; for (let r = 0; r < 4; r++) { for (let i = 0; i < N; i++) { const k = s.seed * 90 + r * 11 + i, x = (i + (r % 2) * .5) / (N - 1) * l * (1 - r * .12) - l / 2 * (1 - r * .12), wide = 1.05 + hash(k, 4) * .3; lump(f, x, K.g(x, 0) + r * .72, -r * .8, wide, k, .85); if (r < 2) K.block(x, -r * .8, .9, 2.4); } yield; }
    if (!cold) for (const x of [-l * .24, l * .02, l * .27]) for (let r = 0; r < 3; r++) { const y = 2.6 - r * .85, z = -1.5 + r * .82, w = .5 + r * .12; f.skin('water'); f.quad([x - w, y - .85, z + .84], [x + w, y - .85, z + .84], [x + w * .9, y, z + .42], [x - w * .9, y, z + .42], [.74, .80, .81]); f.skin(); n.rock(x, .05, 1.1, .7, .14, .35, [.84, .88, .88], { sides: 8, rows: 1, rough: .4 }); }
  },
  boulders(K, s) { const { f } = K, R = s.size[0], n = R ? round(5 + R * .5) : 1; for (let i = 0; i < n; i++) { const a = hash(s.seed, i, 1) * 6.28, d = R * hash(s.seed, i, 2) ** .5, x = cos(a) * d, z = sin(a) * d, r = .35 + hash(s.seed, i, 3) ** 2 * .75, [u, v] = K.w(x, z); if (!K.open(u, v)) continue; lump(f, x, K.g(x, z), z, r, s.seed * 30 + i, .75); if (r > .5) K.block(x, z, r * .8, r); } },
  canopy(K, s) {
    const { f, n } = K, [L, W] = s.size, l = L / 2, w = W / 2, N = round(L / 5), top = x => K.g(x, 0) + 3; let a = null;
    for (let i = 0; i <= N; i++) { const x = -l + L * i / N, y = top(x), z = -w + .5; f.box(x, K.g(x, z) - .1, z, .18, y - K.g(x, z) + .1, .18, WHITE); f.bar([x, y - .05, z], [x, y + .1, w - .2], .07, .04, 4, WHITE); K.block(x, z, .15, y); if (a) { const P = (q, e, h) => [q[0], q[1] + h + (e > 0 ? .16 : 0), e * w]; f.quad(P(a, -1, .22), P(a, 1, .22), P([x, y], 1, .22), P([x, y], -1, .22), WHITE); f.quad(P([x, y], -1, .1), P([x, y], 1, .1), P(a, 1, .1), P(a, -1, .1), TIMBER); for (const e of [-1, 1]) two(f, P(a, e, .1), P([x, y], e, .1), P([x, y], e, .22), P(a, e, .22), WHITE); n.mark(0, .75); n.box((a[0] + x) / 2, (a[1] + y) / 2 + .14, 0, 1.6, .03, .08, WARM, { bottom: true }); n.mark(0, UNWORN); } a = [x, y]; }
  },
  // the residents' hall: glass between slim piers under a wide flat roof
  hall(K, s) {
    const { f, n } = K, [L, W, H] = s.size, l = L / 2, w = W / 2, g = min(K.g(-l, -w), K.g(l, w), K.g(-l, w), K.g(l, -w)) - .3; f.box(0, g, 0, L - .5, H - g, W - .5, STONE); f.box(0, H, 0, L + 1.6, .5, W + 1.6, WHITE, { bottom: true });
    const face = (len, off, turn) => { const c = cos(turn), d = sin(turn), P = (x, y, z) => [x * c + z * d, y, -x * d + z * c], k = round(len / 3); for (let i = 0; i < k; i++) { const a = -len / 2 + len * i / k + .25, b = a + len / k - .5; f.mark(0, hash(i, round(off * 9)) < .6 ? .2 : 0); f.quad(P(a, .3, off), P(b, .3, off), P(b, H - .4, off), P(a, H - .4, off), PANE); f.mark(0, UNWORN); const m = P((a + b) / 2, H * .5, off + .02); n.box(m[0], .3, m[2], .05, H - .7, .05, IRON, { yaw: turn }); const e = P((a + b) / 2, 0, off + .02); n.box(e[0], H * .55, e[2], b - a, .05, .04, IRON, { yaw: turn }); } };
    face(L - .5, w - .24, 0); face(L - .5, w - .24, PI); face(W - .5, l - .24, PI / 2); face(W - .5, l - .24, -PI / 2);
    for (let x = -l + 1; x < l; x += 2) for (const e of [-1, 1]) K.block(x, e * (w - 1), 1, H); for (let z = -w + 1; z < w; z += 2) for (const e of [-1, 1]) K.block(e * (l - 1), z, 1, H);
  },
  planter(K, s) { const { f, n } = K, [L, W] = s.size, C = look(); f.box(0, K.g(0, 0) - .15, 0, L, .65, W, STONE, { top: [.30, .25, .20] }); n.box(0, K.g(0, 0) + .42, W / 2 + .02, L, .06, .5, TIMBER, { bottom: true }); f.skin('leaf', { at: [0, .7, 0] }); for (let i = 0; i < 4; i++) f.rock((i - 1.5) * L / 4.3, .5, 0, L / 7.4, .42 + hash(s.seed, i) * .15, W * .36, tint(C.leaf, .85 + hash(s.seed, i, 2) * .4), { seed: i + s.seed, rough: .15, sunk: .3, sides: 8, rows: 2, smooth: true }); f.skin(); for (let x = -L / 2 + .8; x < L / 2; x += 1.2) K.block(x, 0, W * .45, .6); },
  drum(K, s, { crown }) { const { f } = K, O = circle(20, 4.2), C = look(); ringSlab(f, O, circle(20, 3.75), -.2, .5, STONE, STONE); f.mark(1, UNWORN); f.skin('ground', { bin: 2, of: v => [v[0], v[2]] }); f.slab(circle(20, 3.76), .3, .42, C.lawn); f.skin(); f.mark(0, UNWORN); for (let i = 0; i < 5; i++) { const [x, z] = circle(5, 2.4, .4)[i]; lump(f, x, .42, z, .4 + hash(i, 8) * .3, i + 70); } crown('pine', K.x, K.y + .4, K.z, 8.5, 1, .8, .04, .02); K.block(0, 0, .3, 5); for (const [x, z] of circle(10, 3.7)) K.block(x, z, .8, .5); },
  lamp(K) { AT.lamp(K.f); K.block(0, 0, .12, 4); },
  bench(K) { AT.back(K.f, K.n); for (const e of [-.55, 0, .55]) K.block(e, 0, .28, .5); },
};
export { SHAPES, circle, lump, ringSlab, two };
const look = () => { const m = new Date(Date.now() + 324e5).getUTCMonth() + 1; return SEASON[m === 12 || m < 3 ? 0 : m === 11 ? 1 : m === 3 ? 2 : 3]; };
const SEASON = [{ cold: true, soil: [.43, .385, .275], lawn: [.50, .455, .33], leaf: [.25, .28, .16] }, { cold: false, soil: [.36, .29, .17], lawn: [.42, .43, .22], leaf: [.35, .27, .13] }, { cold: false, soil: [.31, .31, .18], lawn: [.42, .43, .22], leaf: [.21, .31, .13] }, { cold: false, soil: [.22, .30, .13], lawn: [.28, .40, .15], leaf: [.21, .31, .13] }];
export { look as season };
export const build = builder(SHAPES);
// draws a site with the pieces of a table like SHAPES
export function builder(SHAPES) { return function* (s, env, out) {
  const soft = globalThis.__game?.scene?.userData?.yardPlan?.open, W = { x: 0, z: 0, yaw: 0, y: 0, f: out.far, n: out.near, w: (x, z) => [x, z], ground: (x, z) => env.H(x, z) + .135, solid: out.solid, open: soft || (() => true) };
  out.far.mark(0, UNWORN); out.near.mark(0, UNWORN); // just built: no rust or chipped paint
  const r = SHAPES[s.kind](frame(W, s.x, s.z, s.yaw), s, { env, solid: out.solid, text: out.text, crown: out.crown });
  if (r?.next) yield* r;
}; }
export const KINDS = Object.keys(SHAPES);
