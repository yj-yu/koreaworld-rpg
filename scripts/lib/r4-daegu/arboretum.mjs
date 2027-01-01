// Cactus and succulent house of the Daegu Arboretum.
// Published (daegu.go.kr, arboretum menu 00000952): an octagonal glass greenhouse. Position
// and size: a mapped outline 23 m square and 13 m high (OpenStreetMap, ODbL), read here as
// the octagon because it is the only outline of that shape; this reading is estimated.
// Estimated: wall and roof heights, raised lantern, bars, vents, porch, planted ring, colours.
// Frame: an even side of the octagon faces +z.
import { createLeveled, addBox, addPolyFrustum, addStrut, mulberry32, GLASS, addBlob } from '../leveled-kit.mjs';
import { place, at, boxPts, tone } from './hanok.mjs';
import { bench, lamp } from './site.mjs';

export const F = { ry: .847 };
const R = 11.4, WHITE = 0xd6d8d4, STONE = 0xa79c8a, BRICK = 0xa5735a;
const oct = r => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4, q = r / Math.cos(Math.PI / 8); return [Math.cos(a) * q, Math.sin(a) * q]; });
const mix = (a, c, t) => a.map((v, k) => v + (c[k] - v) * t);

/** Glass panel a b c d (low edge a b, high edge d c) with bars standing proud of it. */
function pane({ b, d }, [p, q, r, s], nu, nv, { rng, glass = 0x93aeb0, bar = .06, green = 0, fine = 1, vents = false }) {
  const u = q.map((v, k) => v - p[k]), w = s.map((v, k) => v - p[k]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n); n = n.map(v => v / l); const c = mix(mix(p, q, .5), mix(s, r, .5), .5); if (n[0] * c[0] + n[2] * c[2] < 0) n = n.map(v => -v);
  const P = (a, t, o = 0) => mix(mix(p, q, a), mix(s, r, a), t).map((v, k) => v + n[k] * o);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const g = green && j < green ? [0x7a9486, 0x849c8e, 0x8ca49a][rng() * 3 | 0] : tone(glass, .93 + rng() * .14); b.pushQuad(GLASS, P(i / nu, j / nv), P((i + 1) / nu, j / nv), P((i + 1) / nu, (j + 1) / nv), P(i / nu, (j + 1) / nv), g, n); }
  const W = Math.hypot(...u), T = Math.hypot(...w), hu = bar / W, ht = bar / T;
  for (let i = 0; i <= nu; i++) b.pushQuad(0, P(i / nu - hu / 2, 0, .05), P(i / nu + hu / 2, 0, .05), P(i / nu + hu / 2, 1, .05), P(i / nu - hu / 2, 1, .05), WHITE, n);
  for (let j = 0; j <= nv; j++) b.pushQuad(0, P(0, j / nv - ht / 2, .06), P(1, j / nv - ht / 2, .06), P(1, j / nv + ht / 2, .06), P(0, j / nv + ht / 2, .06), WHITE, n);
  if (fine) { for (let i = 0; i < nu; i++) d.pushQuad(0, P((i + .5) / nu - hu / 4, 0, .035), P((i + .5) / nu + hu / 4, 0, .035), P((i + .5) / nu + hu / 4, 1, .035), P((i + .5) / nu - hu / 4, 1, .035), WHITE, n);
    for (let i = 0; i <= nu; i++) for (const s of [-1, 1]) { const x = i / nu + s * hu / 2; d.pushQuad(0, P(x, 0, 0), P(x, 1, 0), P(x, 1, .05), P(x, 0, .05), tone(WHITE, .8), u.map(v => v * s)); } }
  if (vents) for (const i of [1, 3]) { const a = i / nu + .01, e = (i + 1) / nu - .01; b.pushQuad(GLASS, P(a, .55, .35), P(e, .55, .35), P(e, .95, .07), P(a, .95, .07), 0xa9c0c0, n); d.pushQuad(0, P(a, .53, .37), P(e, .53, .37), P(e, .57, .35), P(a, .57, .35), WHITE, n); for (const x of [a, e]) addStrut(d, P(x, .55, .04), P(x, .55, .34), .02, 0x7d8486); }
}
/** Shape of a column cactus seen through the glass, flat against a wall. at(x, y) is a point on it. */
function cactus(b, at, x, h, w, arms, n) { const G = 0x55705a, q = (a, c, u, v) => b.pushQuad(0, at(a, u), at(c, u), at(c, v), at(a, v), G, n); q(x - w, x + w, 0, h); b.pushTri(0, at(x - w, h), at(x + w, h), at(x, h + w), G, n); for (const s of arms) { const k = x + s * w * 3.1; q(Math.min(x, k), Math.max(x, k), h * .42, h * .42 + w * 1.2); q(k - w * .7, k + w * .7, h * .42, h * (.72 + .08 * s)); } }

export function arboretum() {
  const L = createLeveled({ matte: { rough: .6, metal: .08 }, glass: { rough: .14, metal: .3 }, seed: 44 }), rng = mulberry32(9);
  place(L, F, L => {
    const { b, d } = L, A = oct(R), Bq = oct(4.1), H0 = .75, H1 = 5, H2 = 9, H3 = 10.6, H4 = 12.6;
    for (let i = 0; i < 8; i++) {
      const p = A[i], q = A[(i + 1) % 8], s = Bq[i], r = Bq[(i + 1) % 8], front = i === 1, y = (v, h) => [v[0], h, v[1]];
      const N = [(p[0] + q[0]), 0, (p[1] + q[1])], o = v => [v[0] * 1.015, v[1] * 1.015];
      b.pushQuad(0, y(o(p), -3.6), y(o(q), -3.6), y(o(q), H0), y(o(p), H0), STONE, N); b.pushQuad(0, y(o(p), H0), y(o(q), H0), y(q, H0 + .02), y(p, H0 + .02), 0xbfb8a9, [0, 1, 0]);
      for (let j = 0; j < 2; j++) for (let k = 0; k < 9; k++) { const t = (k + (j ? .5 : 0)) / 9, a = mix(o(p), o(q), t).map(v => v * 1.0012), c = mix(o(p), o(q), t + .0032).map(v => v * 1.0012); d.pushQuad(0, y(a, j * .37), y(c, j * .37), y(c, j * .37 + .37), y(a, j * .37 + .37), 0x776f63, N); }
      { const a = o(p).map(v => v * 1.0012), c = o(q).map(v => v * 1.0012); d.pushQuad(0, y(a, .36), y(c, .36), y(c, .385), y(a, .385), 0x776f63, N); }
      pane(L, [y(p, H0), y(q, H0), y(q, H1), y(p, H1)], 6, 3, { rng, green: 2, bar: .08 });
      { const n = [N[0] / 2 / R, 0, N[2] / 2 / R], W = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (x, v) => { const c = mix(p, q, x / W); return [c[0] + n[0] * .025, H0 + .08 + v, c[1] + n[2] * .025]; };
        for (let j = 0; j < 6; j++) { const x = .75 + j * 1.6 + rng() * .4; if (front && Math.abs(x - W / 2) < 2.2) continue; cactus(j % 2 ? d : b, at, x, 1.1 + rng() * 2.3, .1 + rng() * .07, [[], [1], [-1, 1], [-1]][rng() * 4 | 0], n); } }
      pane(L, [y(p, H1 + .1), y(q, H1 + .1), y(r, H2), y(s, H2)], 5, 4, { rng, glass: 0x9db5b8, vents: i % 2 === 0 });
      pane(L, [y(s, H2), y(r, H2), y(r, H3), y(s, H3)], 2, 1, { rng, glass: 0x7f9698, bar: .1 });
      const e = v => [v[0] * 1.12, v[1] * 1.12]; pane(L, [y(e(s), H3), y(e(r), H3), [r[0] * .04, H4, r[1] * .04], [s[0] * .04, H4, s[1] * .04]], 2, 2, { rng, glass: 0x9db5b8, fine: 0 });
      b.pushQuad(0, y(s, H3 - .02), y(r, H3 - .02), y(e(r), H3), y(e(s), H3), tone(WHITE, .8), [0, -1, 0]);
      // Gutter ring, corner posts and hips.
      const g = v => [v[0] * 1.03, v[1] * 1.03]; b.pushQuad(0, y(g(p), H1 - .12), y(g(q), H1 - .12), y(g(q), H1 + .16), y(g(p), H1 + .16), WHITE, N); b.pushQuad(0, y(g(p), H1 + .16), y(g(q), H1 + .16), y(q, H1 + .1), y(p, H1 + .1), tone(WHITE, .85), [0, 1, 0]); b.pushQuad(0, y(g(p), H1 - .12), y(g(q), H1 - .12), y(q, H1 - .1), y(p, H1 - .1), tone(WHITE, .7), [0, -1, 0]);
      addBox(b, p[0] - .1, p[0] + .1, 0, H1, p[1] - .1, p[1] + .1, WHITE); addStrut(b, y(p, H1 + .1), y(s, H2), .1, WHITE); addStrut(b, y(e(s), H3 + .02), [0, H4, 0], .06, WHITE); addStrut(b, y(s, H2 - .1), y(s, H3), .09, WHITE);
      if (!front) { // Planted ring with rocks and clipped shrubs.
        const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], k = [m[0] / R, m[1] / R], tx = [-k[1], k[0]], Q = (a, c) => [k[0] * (R + c) + tx[0] * a, k[1] * (R + c) + tx[1] * a], T = [Q(-4.3, .25), Q(4.3, .25), Q(4.9, 1.9), Q(-4.9, 1.9)];
        b.pushQuad(0, ...T.map(v => y(v, .16)), 0x86805a, [0, 1, 0]); b.pushQuad(0, y(T[3], -3.4), y(T[2], -3.4), y(T[2], .2), y(T[3], .2), STONE, [k[0], 0, k[1]]);
        for (let j = 0; j < 5; j++) { const v = Q(-3.8 + j * 1.9 + rng() * .5, .95 + rng() * .35), z = .3 + rng() * .28; addBlob(j % 2 ? d : b, { x: v[0], y: .1 + z * .5, z: v[1], rx: z * 1.25, ry: z, rz: z * 1.1, sub: 0, hex: [0x6d7a4c, 0x9b9385, 0x747f55][j % 3], seed: i * 7 + j }); }
      }
    }
    addPolyFrustum(b, { cx: 0, cz: 0, y0: H4 - .1, y1: H4 + .55, r0: .16, r1: .02, sides: 6, hex: WHITE });
    // Entrance porch on the front side: glazed box with a small gable.
    { const z0 = R - .3, z1 = R + 3, w = 1.7, h = 2.7, P = [[[-w, 0, z1], [w, 0, z1], [w, h, z1], [-w, h, z1], 4], [[w, 0, z1], [w, 0, z0], [w, h, z0], [w, h, z1], 3], [[-w, 0, z0], [-w, 0, z1], [-w, h, z1], [-w, h, z0], 3]];
      for (const [p, q, r, s, n] of P) pane(L, [p, q, r, s], n, 2, { rng, glass: 0x7f999c, bar: .07, fine: 0 });
      for (const s of [-1, 1]) pane(L, [[s * (w + .2), h, z1 + .25], [s * (w + .2), h, z0], [0, h + .85, z0], [0, h + .85, z1 + .25]], 3, 1, { rng, glass: 0x9db5b8, fine: 0 });
      b.pushTri(GLASS, [-w, h, z1], [w, h, z1], [0, h + .8, z1], 0x8aa3a5, [0, 0, 1]); addStrut(b, [-w - .2, h, z1 + .25], [0, h + .86, z1 + .25], .06, WHITE); addStrut(b, [w + .2, h, z1 + .25], [0, h + .86, z1 + .25], .06, WHITE);
      for (const x of [-.09, .09]) addBox(d, x - .02, x + .02, .9, 1.7, z1 + .07, z1 + .12, 0x5c6365);
      addBox(b, -2.6, 2.6, -2.5, .02, z1 - .1, z1 + 1.6, 0xa9a296); b.pushQuad(0, [-1.9, .02, z0], [1.9, .02, z0], [1.9, .02, z1], [-1.9, .02, z1], 0xa9a296, [0, 1, 0]); for (let x = -2; x < 2.6; x += .65) d.pushQuad(0, [x, .026, z1 + .05], [x + .02, .026, z1 + .05], [x + .02, .026, z1 + 1.6], [x, .026, z1 + 1.6], 0x7b756b, [0, 1, 0]); }
    // Name stone and clipped shrubs in clay pots by the door.
    addBox(b, 3.1, 4.9, -1, 1.05, 13.5, 13.75, 0x6f6c66); d.pushQuad(0, [3.25, .25, 13.77], [4.75, .25, 13.77], [4.75, .9, 13.77], [3.25, .9, 13.77], 0xcfc8b6, [0, 0, 1]);
    for (const [x, z, h] of [[-2.5, 13.2, .34], [-3.4, 12.9, .26], [2.4, 13.2, .3]]) { addPolyFrustum(b, { cx: x, cz: z, y0: -.6, y1: .42, r0: .22, r1: .33, sides: 7, hex: BRICK }); addBlob(b, { x, y: .4 + h * .7, z, rx: h, ry: h, rz: h, sub: 0, hex: 0x5f7048, seed: x * 10 | 0 }); }
    bench(L, -5.3, 14.6); bench(L, 6.6, 14.6);
  });
  const o = oct(R * 1.02).map(p => at(F, p));
  return { L, coll: [{ pts: o, h: 9 }, { pts: boxPts(F, -1.8, 1.8, R - .4, R + 3.1), h: 3.5 }], poly: [[-13.6, -5.6], [-5.6, -13.6], [5.6, -13.6], [13.6, -5.6], [13.6, 5.6], [8, 15.6], [-8, 15.6], [-13.6, 5.6]].map(p => at(F, p)) };
}
