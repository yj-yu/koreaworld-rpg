// What only 래미안 트리니원 has: the gate folded like a cut diamond, cut stones of dark metal, black rock with moss, falls between slabs, a boarded bridge, a lawn in tiers, one big hackberry.
//   After the words of press reports on the finished estate (scripts/banpo-estate/ground.py); every size and detail is an estimate. All else comes from imun-shapes.js and daejo-shapes.js.
import { hash, mix, tint, UNWORN } from './kit.js';
import { REACH as COMMON, SHAPES as SHARED, circle, season, two } from './imun-shapes.js';
import { REACH as MORE, SHAPES as DAEJO, builder } from './daejo-shapes.js';
const { abs, cos, max, min, PI, round, sin } = Math;
const METAL = [.235, .245, .255], EMERALD = [.16, .34, .29], STONE = [.60, .595, .57], BLACK = [.235, .24, .245], MOSS = [.27, .34, .15], TIMBER = [.46, .34, .235], WARM = [1, .88, .66], WHITE = [.86, .86, .84], IRON = [.17, .175, .18], SILVER = [.80, .82, .83];
export { season };
export const REACH = { ...COMMON, house: MORE.house, brilliant: 15.5, gem: 2, blackstone: 7, falls: 5.5, footbridge: 5, tiers: 12, hackberry: 7 };

const SHAPES = {
  ...SHARED, house: DAEJO.house,
  // a roof of folded triangles on four legs that widen upwards: two lanes under its middle, a walk on either side
  *brilliant(K, s, { text }) {
    const { f, n } = K, [L, D] = s.size, w = L / 2, d = D / 2, N = 6, foot = max(K.g(-w, 0), K.g(0, 0), K.g(w, 0)), y = foot + 6.1;
    const X = i => -w + L * i / N, Y = (i, z) => y + (i % 2 ? .75 : 0) * (z ? 1 : .2), P = (i, z) => [X(i), Y(i, z), z * d * (i % 2 ? .9 : 1)];
    for (let i = 0; i < N; i++) for (const z of [-1, 1]) {
      // one fold: four sides that meet in a point above, and a shallow one below with a seam of light round it
      const A = [P(i, 0), P(i + 1, 0), P(i + 1, z), P(i, z)], c = [X(i + .5), y + 1.75 - abs(i - 2.5) * .14, z * d * .5], u = [X(i + .5), y - .12, z * d * .5], k = i * 2 + (z > 0);
      for (let j = 0; j < 4; j++) {
        const a = A[j], b = A[(j + 1) % 4], col = tint(j === k % 4 ? EMERALD : METAL, .82 + .42 * hash(k, j));
        if (z > 0) { f.tri(b, a, c, col); f.tri(a, b, u, tint(METAL, .9 + .5 * hash(k, j, 7))); } else { f.tri(a, b, c, col); f.tri(b, a, u, tint(METAL, .9 + .5 * hash(k, j, 7))); }
        if (j === 1 || j === 2) { n.mark(0, .9); n.bar([a[0], a[1] - .04, a[2]], [b[0], b[1] - .04, b[2]], .035, .035, 4, WARM); n.mark(0, UNWORN); }
      }
      if (i % 2) yield;
    }
    for (const e of [-1, 1]) for (const x of [e * (w - 1.4), e * 6.3]) {
      const g = K.g(x, 0), B = [[-.34, -.5], [.34, -.5], [.34, .5], [-.34, .5]], T = [[-1.05, -2.1], [1.05, -2.1], [1.05, 2.1], [-1.05, 2.1]];
      B.forEach(([a, b], i) => { const j = (i + 1) % 4, p = [x + a, g - .2, b], q = [x + B[j][0], g - .2, B[j][1]], r = [x + T[j][0], y + .1, T[j][1]], t = [x + T[i][0], y + .1, T[i][1]], m = [(p[0] + q[0] + r[0] + t[0]) / 4 * 1.0, g + 2.6, (p[2] + q[2] + r[2] + t[2]) / 4 * .8]; for (const [o, v, h] of [[p, t, 1], [t, r, .86], [r, q, 1.16], [q, p, .94]]) f.tri(o, v, m, tint(METAL, h * 1.15)); });
      K.block(x, 0, .6, y); n.mark(0, .7); n.box(x, K.g(x, 0) - .05, 0, 1.3, .12, 1.7, WARM); n.mark(0, UNWORN); f.box(x, K.g(x, 0) - .1, 0, 1.2, .3, 1.6, STONE);
    }
    yield;
    // the guard's booth on the island of the eastern legs, a barrier over each lane
    const bx = 6.3, bz = 3.1, g = K.g(bx, bz); f.box(bx, g - .1, bz, 1.5, 2.6, 2, METAL); n.mark(0, .3); n.box(bx, g + .95, bz, 1.52, 1.15, 1.8, [.42, .48, .50]); n.mark(0, UNWORN); f.box(bx, g + 2.5, bz, 1.9, .14, 2.5, WHITE); K.block(bx, bz, .95, 2.6);
    for (const e of [-1, 1]) { const x = e * 4.55, z = e * -1.5, h = K.g(x, z); n.box(x, h - .05, z, .34, 1.05, .34, SILVER, { top: IRON }); n.bar([x, h + .86, z], [x - e * 3.9, h + .9, z], .045, .035, 6, WHITE, 1); for (let k = 0; k < 4; k++) n.bar([x - e * (.6 + k * .9), h + .87, z], [x - e * (.98 + k * .9), h + .875, z], .05, .05, 6, [.72, .17, .14]); K.block(x, z, .25, 1); }
    const name = '래미안 트리니원'; for (const k of [1, -1]) { const x = k * -9.4, z = k * 1.05, h = K.g(x, 0); f.box(x, h - .15, 0, 3.9, 1.75, 1.9, tint(METAL, .9)); const p = K.w(x, z); text(name, p[0], p[1], sin(K.yaw) * k, cos(K.yaw) * k, 3.1, K.y + h + .95, .6, SILVER); for (const q of [-1.2, 0, 1.2]) K.block(x + q, 0, .9, 1.7); }
  },
  // a cut stone as high as a man and a half, of dark metal with one green side
  gem(K, s) {
    const { f } = K, g = K.g(0, 0), a = circle(7, .55), b = circle(7, 1.25, .22), t = circle(7, .62, .1), at = (q, y) => [q[0], g + y, q[1]], c = (i, k) => tint(i === round(s.seed) % 7 ? mix(EMERALD, METAL, .2) : METAL, .8 + .6 * hash(s.seed, i, k));
    f.box(0, g - .15, 0, 1.9, .3, 1.9, STONE);
    for (let i = 0; i < 7; i++) { const j = (i + 1) % 7; f.tri(at(a[j], .15), at(a[i], .15), at(b[i], 1.55), c(i, 1)); f.tri(at(b[j], 1.55), at(a[j], .15), at(b[i], 1.55), c(i, 2)); f.tri(at(b[j], 1.55), at(b[i], 1.55), at(t[j], 2.35), c(i, 3)); f.tri(at(t[j], 2.35), at(b[i], 1.55), at(t[i], 2.35), c(i, 4)); f.tri(at(t[j], 2.35), at(t[i], 2.35), [0, g + 2.42, 0], c(i, 5)); }
    K.block(0, 0, 1, 2.4);
  },
  // black rock among moss
  blackstone(K, s) {
    const { f } = K, R = s.size[0], N = R ? round(4 + R * 1.6) : 2;
    for (let i = 0; i < N; i++) {
      const a = hash(s.seed, i, 1) * 6.28, d = R * hash(s.seed, i, 2) ** .5, x = cos(a) * d, z = sin(a) * d, r = .38 + hash(s.seed, i, 3) ** 2 * .8, [u, v] = K.w(x, z); if (!K.open(u, v) && R) continue;
      f.skin('stone').rock(x, K.g(x, z), z, r, r * .85, r * (.7 + hash(s.seed, i, 4) * .4), tint(BLACK, .85 + hash(s.seed, i, 5) * .5), { seed: s.seed * 30 + i, rough: .5, sunk: .3, sides: 7, rows: 3 }).skin(); if (r > .5) K.block(x, z, r * .8, r);
      if (i % 2) { const e = a + 1.2, p = x + cos(e) * (r + .5), q = z + sin(e) * (r + .5); f.skin('leaf', { at: [p, 0, q] }).rock(p, K.g(p, q), q, .75, .2, .6, season().cold ? tint(MOSS, .85) : MOSS, { seed: i, rough: .2, sunk: .4, sides: 9, rows: 2, smooth: true }).skin(); }
    }
  },
  // the head of the stream: water slides over flat black slabs laid like a stair
  *falls(K, s) {
    const { f, n } = K, l = s.size[0], rows = 4, wet = !season().cold;
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < 5; i++) { const k = s.seed * 60 + r * 7 + i, x = ((i + (r % 2) * .5) / 4.5 - .5) * l * (1 - r * .08), z = -r * .85 + (hash(k, 2) - .5) * .3, big = 1 + hash(k, 1) * .35; f.skin('stone').rock(x, K.g(x, 0) + r * .42, z, big, .34, .85, tint(BLACK, .9 + hash(k, 3) * .5), { seed: k, rough: .35, sunk: .4, sides: 7, rows: 2 }).skin(); if (r < 2) K.block(x, z, .9, .8 + r * .4); }
      if (r && wet) { const y = K.g(0, 0) + r * .42 + .36, z = -r * .85 + .55, w = .9 + (rows - r) * .15; f.skin('water'); f.quad([-w, y, z - .9], [-w, y, z], [w, y, z], [w, y, z - .9], [.62, .68, .68]); f.quad([-w, y, z], [-w, y - .44, z + .12], [w, y - .44, z + .12], [w, y, z], [.78, .84, .85]); f.skin(); }
      yield;
    }
  },
  // boards over the stream with a slender rail
  footbridge(K, s) {
    const { f, n } = K, l = s.size[0] / 2, N = 12, top = x => max(K.g(-l, 0), K.g(l, 0)) + .12 + .32 * (1 - (x / l) ** 2);
    for (let i = 0; i < N; i++) { const a = -l + 2 * l * i / N, b = a + 2 * l / N; f.quad([a, top(a), 1.1], [b, top(b), 1.1], [b, top(b), -1.1], [a, top(a), -1.1], tint(TIMBER, .92 + .16 * hash(s.seed, i))); for (const e of [-1, 1]) { two(f, [a, top(a) - .24, e * 1.1], [b, top(b) - .24, e * 1.1], [b, top(b), e * 1.1], [a, top(a), e * 1.1], IRON); n.bar([a, top(a) + 1, e * 1.05], [b, top(b) + 1, e * 1.05], .03, .03, 5, IRON); n.bar([a, top(a), e * 1.05], [a, top(a) + 1, e * 1.05], .018, .018, 4, IRON); K.block((a + b) / 2, e * 1.08, .12, top(a) + 1); } }
  },
  // a lawn that rises in three curved steps, each held by a line of pale stone, looking over the pond
  *tiers(K, s) {
    const { f } = K, r = s.size[0], N = 16, lawn = season().lawn, a0 = PI * 1.12, a1 = PI * 1.88, P = (i, q, y) => { const t = a0 + (a1 - a0) * i / N; return [cos(t) * q, y, sin(t) * q + r * .55]; }, lo = min(K.g(-r * .6, 0), K.g(r * .6, 0), K.g(0, -r * .4));
    for (let k = 0; k < 3; k++) {
      const a = r * (.5 + k * .16), b = r * (.5 + (k + 1) * .16), h = lo + .32 * (k + 1);
      for (let i = 0; i < N; i++) {
        f.quad(P(i, a, h - .6), P(i + 1, a, h - .6), P(i + 1, a, h), P(i, a, h), STONE); f.quad(P(i, a, h), P(i + 1, a, h), P(i + 1, a + .4, h), P(i, a + .4, h), tint(STONE, 1.08));
        f.mark(1, UNWORN).skin('ground', { bin: 2, of: v => [v[0], v[2]] }); f.quad(P(i, a + .4, h), P(i + 1, a + .4, h), P(i + 1, b, h), P(i, b, h), lawn); f.skin().mark(0, UNWORN);
        if (k === 2) f.quad(P(i + 1, b, h - 1.3), P(i, b, h - 1.3), P(i, b, h), P(i + 1, b, h), tint(STONE, .9));
        if (i % 2) { const p = P(i, (a + b) / 2, 0); K.block(p[0], p[2], .9, h); }
      }
      for (const i of [0, N]) { const q = [P(i, a, h - .9), P(i, a, h), P(i, b, h), P(i, b, h - .9)]; two(f, ...q, STONE); }
      yield;
    }
  },
  // the old hackberry in the middle of the turning ring: three heavy limbs, props of timber, a low wall of stone round its foot
  hackberry(K, s, { crown }) {
    const { f, n } = K, O = circle(20, 4.3), I = circle(20, 3.9); crown('zelk', K.x, K.y - .05, K.z, 12.5, 1.25, s.seed % 6, 0, 0);
    for (let i = 0; i < 20; i++) { const j = (i + 1) % 20, p = (q, y) => [q[0], K.g(q[0], q[1]) + y, q[1]]; n.quad(p(I[i], .42), p(I[j], .42), p(O[j], .42), p(O[i], .42), tint(STONE, 1.08)); n.quad(p(O[j], -.05), p(O[i], -.05), p(O[i], .42), p(O[j], .42), STONE); n.quad(p(I[i], .1), p(I[j], .1), p(I[j], .42), p(I[i], .42), STONE); K.block((O[i][0] + I[i][0]) / 2, (O[i][1] + I[i][1]) / 2, .35, .45); }
    for (const a of [.5, 2.6, 4.7]) f.bar([cos(a) * 2.7, K.g(0, 0) - .1, sin(a) * 2.7], [cos(a) * .35, K.g(0, 0) + 2.9, sin(a) * .35], .06, .055, 7, TIMBER);
    K.block(0, 0, .5, 5);
  },
};
export const build = builder(SHAPES);
export const KINDS = Object.keys(SHAPES);
