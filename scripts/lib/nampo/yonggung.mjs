// Songdo Yonggung cloud bridge, Amnam park to Dongseom islet: 127.1 m, 2 m wide, about 25 m above the sea.
// Plan read by eye from an aerial view and a tourism office drone photo (reference only): red stepped approach,
// one white pylon whose two legs lean back and open upwards, a wide deck, a round deck over the channel,
// a narrow span and a railed loop round the islet top. x east, z south, y = 0 is sea level.
// Estimated: heights, sections, cable sag, rock surface.
import { GLOW, addBox, addStrut, tube, ribbon, slab, mulberry32 } from '../leveled-kit.mjs';
import { WHITE, CONC, prism } from './common.mjs';

const DECK = 25, Z = 15.6, PALE = 0xd2d4d0, TEAL = 0xc6ccca, GRATE = 0x8a9296, GOLD = 0xb8a874, RED = 0x8a5648;
const LOOP = [[36.4, 11.1], [41.2, 9.3], [47, 10.9], [54.7, 12.9], [59.4, 14], [62.9, 18.2], [65, 24.6], [64.2, 32.7], [59.1, 34.3], [50.9, 33.4], [44.8, 30.9], [38.6, 28.4], [35.7, 24.9], [35.2, 20.5]];
const ISLE = [[8.5, 4], [19.5, -2.6], [35, -4.5], [54.5, 5.6], [66.5, 12.5], [73, 22.6], [69, 32.9], [61.5, 37.4], [48, 45], [29.4, 43.8], [13.5, 38.2], [6, 33.5], [4.8, 26.8], [8.7, 16.4]];

export function build(L) {
  const { b, d } = L, rng = mulberry32(9);
  // Railed walk along points: grating floor, edge beams, posts, rails, a warm light line.
  const strip = (pts, w, { sides = [-1, 1], closed = false, floor = GRATE } = {}) => {
    const n = pts.length, N = closed ? n : n - 1, nr = pts.map((p, i) => { const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], c = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[2] - a[2]); return [(c[2] - a[2]) / l, -(c[0] - a[0]) / l]; });
    const at = (i, t, y) => { const p = pts[i % n], q = nr[i % n]; return [p[0] + q[0] * t, p[1] + y, p[2] + q[1] * t]; };
    for (let i = 0; i < N; i++) {
      const j = i + 1;
      b.pushQuad(0, at(i, -w, 0), at(i, w, 0), at(j, w, 0), at(j, -w, 0), floor, [0, 1, 0]);
      b.pushQuad(0, at(i, -w, -.3), at(i, w, -.3), at(j, w, -.3), at(j, -w, -.3), 0x6d767a, [0, -1, 0]);
      const span = Math.hypot(at(j, 0, 0)[0] - at(i, 0, 0)[0], at(j, 0, 0)[2] - at(i, 0, 0)[2]), m = Math.max(1, Math.round(span / 2.2));
      const mix = (s, y, t) => at(i, s, y).map((v, k) => v + (at(j, s, y)[k] - v) * t);
      for (const s of sides) {
        const o = s * (w + .06);
        b.pushQuad(0, at(i, o, -.45), at(i, o, .12), at(j, o, .12), at(j, o, -.45), TEAL);
        ribbon(b, [at(i, o, 1.24), at(j, o, 1.24)], .1, PALE);
        b.pushQuad(0, at(i, o - .06, 1.29), at(i, o + .06, 1.29), at(j, o + .06, 1.29), at(j, o - .06, 1.29), PALE, [0, 1, 0]);
        for (const h of [.35, .62, .9]) ribbon(h === .62 ? b : d, [at(i, o, h), at(j, o, h)], .035, 0xb7bcbb);
        b.pushQuad(GLOW, at(i, o * 1.012, -.1), at(i, o * 1.012, 0), at(j, o * 1.012, 0), at(j, o * 1.012, -.1), GOLD);
        for (let k = 0; k < m; k++) { const p = mix(o, 0, k / m); ribbon(b, [p, [p[0], p[1] + 1.24, p[2]]], .07, PALE, { across: [1, 0, 0] }); ribbon(d, [p, [p[0], p[1] + 1.24, p[2]]], .07, PALE, { across: [0, 0, 1] }); }
        for (let k = 0; k < m * 5; k++) { const p = mix(o, .1, k / m / 5); ribbon(d, [p, [p[0], p[1] + 1.1, p[2]]], .018, 0xb7bcbb, { across: [.7, 0, .7] }); }
      }
      for (let k = 0; k < m; k++) { const t = (k + .5) / m; d.pushQuad(0, mix(-w, .012, t), mix(w, .012, t), mix(w, .012, t + .012), mix(-w, .012, t + .012), 0x5d666a, [0, 1, 0]); }
    }
    return at;
  };
  // Islet: bedded cliffs under a scrub cap.
  const M = 7, N = 34, ringAt = t => { const s = t * ISLE.length, i = Math.floor(s) % ISLE.length, f = s - Math.floor(s), g = k => ISLE[(i + k + ISLE.length) % ISLE.length];
    return [0, 1].map(m => .5 * (2 * g(0)[m] + (g(1)[m] - g(-1)[m]) * f + (2 * g(-1)[m] - 5 * g(0)[m] + 4 * g(1)[m] - g(2)[m]) * f * f + (3 * g(0)[m] - g(-1)[m] - 3 * g(1)[m] + g(2)[m]) * f ** 3)); };
  const C = [49, 21.5], grid = [];
  for (let j = 0; j <= M; j++) {
    const v = j / M, y = j === 0 ? -8 : -.5 + 22 * Math.pow(v, 1.25), k = j === 0 ? 1.06 : 1 - .52 * Math.pow(v, 1.05);
    grid.push(Array.from({ length: N }, (_, i) => { const p = ringAt(i / N), q = k + (j && j < M ? (rng() - .5) * .1 - (j % 2 ? .035 : 0) : 0); return [C[0] + (p[0] - C[0]) * q, y + (j && j < M ? (rng() - .5) * 1.6 : 0), C[1] + (p[1] - C[1]) * q]; }));
  }
  const rock = [0x8d7a6d, 0x9a8878, 0x7d6d62, 0xa39283, 0x877468], wet = [0x55504a, 0x5f5850], green = [0x6d7550, 0x7d8058, 0x5f6a47, 0x8a8a5c];
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const k = (i + 1) % N, q = [grid[j][i], grid[j + 1][i], grid[j + 1][k], grid[j][k]], pick = () => j < 1 ? wet[Math.floor(rng() * 2)] : j > 4 && rng() < .45 ? green[Math.floor(rng() * 4)] : rock[Math.floor(rng() * 5)];
    b.pushTri(0, q[0], q[1], q[2], pick()); b.pushTri(0, q[0], q[2], q[3], pick());
  }
  const top = grid[M], hump = top.map(p => [C[0] + (p[0] - C[0]) * .5, 22.3 + rng() * .9, C[1] + (p[2] - C[1]) * .5]);
  for (let i = 0; i < N; i++) { const k = (i + 1) % N; b.pushQuad(0, top[i], hump[i], hump[k], top[k], green[i % 4]); b.pushTri(0, hump[i], [C[0], 23.4, C[1]], hump[k], green[(i * 7) % 4]); }
  for (let k = 0; k < 14; k++) { const a = rng() * 6.28, r = 3 + rng() * 6, x = C[0] + Math.cos(a) * r, z = C[1] + Math.sin(a) * r * .7, h = .7 + rng() * .8, R = .6 + rng() * .7, o = rng() * 3; for (let i = 0; i < 5; i++) { const p = q => [x + Math.cos(o + q * 1.257) * R, 22.4, z + Math.sin(o + q * 1.257) * R]; b.pushTri(0, p(i), [x, 22.6 + h, z], p(i + 1), green[(k + i) % 4]); } }
  // Red stepped approach from the ticket booth down to the pylon.
  const A0 = [-61.6, 32.4, 10.4], A1 = [-36, DECK, 14.9], K = 32;
  { const l = Math.hypot(A1[0] - A0[0], A1[2] - A0[2]), u = [(A1[0] - A0[0]) / l, (A1[2] - A0[2]) / l], p = (s, y, t) => [A0[0] + u[0] * s - u[1] * t, y, A0[2] + u[1] * s + u[0] * t], h = (A0[1] - DECK) / K, r = l / K;
    for (let i = 0; i < K; i++) { const y = A0[1] - (i + 1) * h, s = i * r; b.pushQuad(0, p(s, y, -2.1), p(s, y, 2.1), p(s + r, y, 2.1), p(s + r, y, -2.1), i % 5 === 4 ? 0x75483c : RED, [0, 1, 0]); b.pushQuad(0, p(s, y, -2.1), p(s, y + h, -2.1), p(s, y + h, 2.1), p(s, y, 2.1), 0x6a4237, [u[0], 0, u[1]]); }
    for (const t of [-2.15, 2.15]) {
      b.pushQuad(0, p(0, A0[1] - 5, t), p(0, A0[1], t), p(l, DECK, t), p(l, DECK - 9, t), 0xa39e94); ribbon(b, [p(0, A0[1] + 1.2, t), p(l, DECK + 1.2, t)], .1, PALE); ribbon(b, [p(0, A0[1] + .65, t), p(l, DECK + .65, t)], .05, PALE);
      for (let i = 0; i <= 12; i++) { const s = l * i / 12, y = A0[1] + (DECK - A0[1]) * i / 12; tube(b, [p(s, y - .3, t), p(s, y + 1.2, t)], .045, PALE, { sides: 4 }); }
    }
    const f = (s0, s1, t0, t1, y0, y1, hex) => prism(b, [p(s0, 0, t0), p(s1, 0, t0), p(s1, 0, t1), p(s0, 0, t1)].map(q => [q[0], q[2]]), y0, y1, hex);
    f(-6, 0, -3.2, 3.2, 27, A0[1], 0xa8a399); f(-5.4, -1.6, .9, 3, A0[1], A0[1] + 2.5, 0xc9c7c0); f(-6.2, -.6, -3.1, 3.3, A0[1] + 2.9, A0[1] + 3.15, WHITE);
    for (const [s, t] of [[-5.8, -2.8], [-1, -2.8], [-1, 3], [-5.8, 3]]) tube(b, [p(s, A0[1], t), p(s, A0[1] + 2.95, t)], .09, WHITE, { sides: 6 });
  }
  // Decks: narrow at the pylon, wide in the middle, round over the channel, narrow to the islet.
  const line = (x0, x1, n, w, o) => strip(Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, DECK, Z + (x0 + (x1 - x0) * i / n + 36) * .008]), w, o);
  line(-36, -11, 11, 1.5); line(-11, 1.6, 6, 3.2); line(10.4, 35, 11, 1.1);
  for (const x of [-11, 1.6]) for (const s of [-1, 1]) { const z = Z + .3, a = x < 0 ? 1.5 : 2; ribbon(b, [[x, DECK + 1.2, z + s * a], [x, DECK + 1.2, z + s * 3.25]], .12, PALE); ribbon(b, [[x, DECK + .6, z + s * a], [x, DECK + .6, z + s * 3.25]], .06, PALE); }
  const O = [6, Z + .33], R = 4.9, seg = 24, P = (r, i, y) => [O[0] + Math.cos(i / seg * 2 * Math.PI) * r, y, O[1] + Math.sin(i / seg * 2 * Math.PI) * r];
  for (let i = 0; i < seg; i++) {
    b.pushTri(0, [O[0], DECK + .03, O[1]], P(R, i + 1, DECK + .03), P(R, i, DECK + .03), 0x9aa9ae, [0, 1, 0]); b.pushTri(0, [O[0], DECK - .28, O[1]], P(R, i, DECK - .28), P(R, i + 1, DECK - .28), 0x6d767a, [0, -1, 0]);
    b.pushQuad(0, P(R, i, DECK - .5), P(R, i, DECK + .14), P(R, i + 1, DECK + .14), P(R, i + 1, DECK - .5), TEAL); b.pushQuad(GLOW, P(R + .03, i, DECK - .12), P(R + .03, i, DECK), P(R + .03, i + 1, DECK), P(R + .03, i + 1, DECK - .12), GOLD);
    if (Math.abs(Math.sin((i + .5) / seg * 2 * Math.PI)) > .32) { for (const h of [.4, .8, 1.24]) ribbon(b, [P(R, i, DECK + h), P(R, i + 1, DECK + h)], h > 1 ? .1 : .04, PALE); tube(b, [P(R, i, DECK), P(R, i, DECK + 1.24)], .04, PALE, { sides: 4 }); }
    if (i % 3 === 0) ribbon(b, [[O[0], DECK + .05, O[1]], P(R, i, DECK + .05)], .1, PALE, { across: [-Math.sin(i / seg * 6.283), 0, Math.cos(i / seg * 6.283)] });
  }
  for (const r of [1.7, 3.3]) for (let i = 0; i < seg; i++) b.pushQuad(0, P(r, i, DECK + .055), P(r + .12, i, DECK + .055), P(r + .12, i + 1, DECK + .055), P(r, i + 1, DECK + .055), PALE, [0, 1, 0]);
  // Loop round the islet top, with an opening at the bridge, on raking struts.
  const lp = [...LOOP.map(([x, z]) => [x, DECK, z])], at = strip([[36, DECK, Z + .6], ...lp, [36, DECK, Z + .6]], 1.05);
  slab(b, [[34.4, Z - 2.4], [37.6, Z - 2.4], [37.6, Z + 3.6], [34.4, Z + 3.6]], DECK + .02, GRATE); slab(b, [[34.4, Z - 2.4], [37.6, Z - 2.4], [37.6, Z + 3.6], [34.4, Z + 3.6]], DECK - .3, 0x6d767a, { down: true });
  for (let i = 1; i <= LOOP.length; i++) { const p = at(i, 0, -.3), q = [C[0] + (p[0] - C[0]) * .86, 20.4, C[1] + (p[2] - C[1]) * .86]; addStrut(b, p, q, .16, WHITE); addStrut(b, at(i, -1, -.35), at(i, 1, -.35), .1, TEAL); }
  // Pylon: two box legs from the deck edges, leaning back and opening upwards, with a gate beam.
  const F = [-24.5, Z + .1], T = [-31.2, DECK + 17], leg = (h, s) => [F[0] + (T[0] - F[0]) * h, DECK - .5 + 17.5 * h, F[1] + s * (2.35 + 7 * h)];
  for (const s of [-1, 1]) {
    const box = (h, k) => { const p = leg(h, s), a = .95 - .3 * h, c = .62 - .1 * h; return [[-a, -c], [a, -c], [a, c], [-a, c]].map(([x, z]) => [p[0] + x * k, p[1], p[2] + z * k]); };
    const lo = box(0, 1.15), hi = box(1, 1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(0, lo[i], hi[i], hi[j], lo[j], i % 2 ? 0xc9c8c2 : WHITE); } b.pushQuad(0, ...hi, 0xc9c8c2, [0, 1, 0]);
    prism(b, [[F[0] - 2.4, F[1] + s * 2.9 - 1.5], [F[0] + 2.2, F[1] + s * 2.9 - 1.5], [F[0] + 2.2, F[1] + s * 2.9 + 1.5], [F[0] - 2.4, F[1] + s * 2.9 + 1.5]], 4, DECK - .5, CONC);
    for (const h of [.25, .5, .75]) { const q = box(h, 1.12); tube(d, q, .03, 0xa9aaa6, { sides: 3, closed: true }); }
    // Backstay to its anchor block, main cable to the islet, hangers to the deck edge.
    const an = s < 0 ? [-58, 33.4, 5] : [-60.5, 33, 22]; tube(b, [leg(.96, s), an], .07, 0xc0c4c3, { sides: 5 }); addBox(b, an[0] - 1.5, an[0] + 1.5, 24, an[1] + .6, an[2] - 1.4, an[2] + 1.4, 0xb3afa5);
    const cab = t => { const p = leg(.96, s), q = [35, DECK + 1.5, Z + .55 + s * 1.7], y = p[1] + (q[1] - p[1]) * t - 5.2 * 4 * t * (1 - t) * (1 - .35 * t), w = Math.pow(1 - t, 2.2); return [p[0] + (q[0] - p[0]) * t, Math.max(DECK + 1.5, y), q[2] + (p[2] - q[2]) * w]; };
    tube(b, Array.from({ length: 23 }, (_, i) => cab(i / 22)), .06, 0xc0c4c3, { sides: 4 });
    for (let i = 3; i < 21; i++) { const c = cab(i / 22), x = c[0], w = x < -11 ? 1.56 : x < 1.6 ? 3.26 : x < 10.4 ? 0 : 1.16; if (w) ribbon(b, [c, [x, DECK + .1, Z + (x + 36) * .008 + s * w]], .04, 0xb7bcbb, { across: [1, 0, 0] }); }
  }
  { const p = leg(.3, -1), q = leg(.3, 1); addStrut(b, p, q, .85, WHITE); const r = leg(.02, -1), u = leg(.02, 1); addStrut(b, [r[0], r[1] - .6, r[2]], [u[0], u[1] - .6, u[2]], .8, WHITE); }
  // Low piers that carry the wide deck on the park side rocks.
  for (const x of [-9, 0]) for (const s of [-1, 1]) tube(b, [[x, -4, Z + .3 + s * 2.3], [x, DECK - .4, Z + .3 + s * 2.3]], .32, PALE, { sides: 7 });

}
