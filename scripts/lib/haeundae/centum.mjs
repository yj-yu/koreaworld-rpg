// Centum tech block: two office slabs side by side with a recessed glass core, on the outline in the map.
import { createLeveled, ribbon, slab, walls, tube, lathe, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { prism } from './frame.mjs';

const ALU = 0xc6cac9, WHITE = 0xd3d3ce, STONE = 0x9b958b, DARK = 0x33424e, STEEL = 0xaab0b2;
// Map outline (ODbL) moved by [-15, 18] so that the origin is its middle.
export const CENTUM_PLAN = [[47.1, -44.2], [37.6, -37.7], [42.5, -30.2], [45.3, -32.1], [53.9, -18.7], [-5.4, 21.7], [-12.6, 10.6], [-1.2, 2.9], [-7.9, -7.4], [-14.4, -2.9], [-23.6, -17], [37.6, -58.8]].map(([x, z]) => [+(x - 15).toFixed(1), +(z + 18).toFixed(1)]);
const [A, B, C, D, E, F, G, H, I, J, K, M] = CENTUM_PLAN;
const BASE = 9.6, FL = 3.95;

export function centum() {
  const L = createLeveled({ emissive: [1, .87, .66], matte: { rough: .5, metal: .15 }, seed: 47, flat: true }), { b, d } = L, rand = mulberry32(35177);
  const shade = (hex, k) => [16, 8, 0].reduce((s, q) => s | Math.max(0, Math.min(255, ((hex >> q) & 255) + k)) << q, 0);
  // One slab of offices. `fins` gives upright blades, otherwise floors read as pale bands.
  const block = (ring, floors, { fins = false, link = false } = {}) => {
    const top = BASE + floors * FL;
    walls(ring, (e, i) => {
      const long = e.len > 30, n = Math.max(2, Math.round(e.len / 3.6)), w = e.len / n;
      // Glass strips in slightly different tints, six floors at a time.
      const st = Math.ceil(floors / 4);
      for (let c = 0; c < n; c++) for (let r = 0; r < st; r++) e.quad(b, c * w, (c + 1) * w, BASE + (top - BASE) * r / st, BASE + (top - BASE) * (r + 1) / st, 0, shade(link ? 0x3b4f5a : fins ? 0x52676f : 0x5a6f78, Math.floor(rand() * 20) - 8), GLASS);
      for (let f = 0; f <= floors; f++) { const y = BASE + f * FL; e.quad(b, 0, e.len, y - (fins || link ? .28 : .5), y + (fins || link ? .22 : .62), fins || link ? .07 : .16, link ? 0x6e7f88 : fins ? 0x8b999f : ALU); }
      if (!link) {
        const p = fins ? Math.max(2, Math.round(e.len / 4.1)) : long ? 9 : 2;
        for (let c = 0; c <= p; c++) { const s = Math.min(e.len - .22, Math.max(.22, e.len * c / p)); if (fins || c % 3 === 0 || !long) e.bar(b, s - .22, s + .22, BASE, top, 0, fins ? .62 : .3, WHITE); }
      }
      // Rooms lit in the evening, scattered in short runs (estimated).
      for (let k = 0; k < (link ? 5 : long ? 26 : 5); k++) { const c = Math.floor(rand() * n), f = Math.floor(rand() * floors), run = Math.min(n - c, 1 + Math.floor(rand() * 2.4)), y = BASE + f * FL; e.quad(b, c * w + .3, (c + run) * w - .3, y + .75, y + FL - .6, .03, [0x7d8078, 0x6b7a80, 0x86837a][k % 3], GLOW); }
      for (let c = 1; c < n * 2; c++) { const p = [e.p(c * w / 2, BASE, .1), e.p(c * w / 2, top, .1)]; ribbon(d, p, .09, 0x9fabb0, { across: [e.dx, 0, e.dz] }); }
      for (let f = 0; f < Math.min(12, floors); f++) { const y = BASE + f * FL + (fins ? 1.1 : 2.7); ribbon(d, [e.p(0, y, .09), e.p(e.len, y, .09)], .07, 0x9fabb0); }
    });
    return top;
  };
  const NORTH = [K, M, A, J], SOUTH = [G, D, E, F], LINK = [I, B, C, H];
  const t1 = block(NORTH, 21), t2 = block(SOUTH, 20, { fins: true }), t3 = block(LINK, 21, { link: true });
  // Roofs behind parapets. The north slab ends in an open frame, the lift core stands a little higher.
  slab(b, NORTH, t1 + .1, 0x8c918e); slab(b, SOUTH, t2 + .1, 0x8c918e);
  prism(b, LINK, t3, t3 + 4.2, 0x66767f, { top: 0x7d8482 });
  walls(SOUTH, e => { e.bar(b, 0, e.len, t2 + .2, t2 + 1.5, -.3, .2, WHITE); e.quad(b, 0, e.len, t2 + .1, t2 + 1.5, -.3, 0xb5b8b4); });
  walls(NORTH, (e, i) => {
    const n = Math.round(e.len / 5.2); e.bar(b, 0, e.len, t1 + 3, t1 + 3.6, -.35, .3, WHITE);
    b.pushQuad(0, e.p(0, t1 + 3, -.35), e.p(0, t1 + 3.6, -.35), e.p(e.len, t1 + 3.6, -.35), e.p(e.len, t1 + 3, -.35), WHITE);
    for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .2, Math.max(.2, e.len * c / n)); e.bar(b, s - .18, s + .18, t1, t1 + 3, -.3, .2, WHITE); }
    e.bar(b, 0, e.len, t1, t1 + .9, 0, .2, ALU);
    if (i < 2) e.quad(b, 1, e.len - 1, t1 + 3.18, t1 + 3.34, .33, 0xe9d9b6, GLOW);
  });
  // Cooling towers, ducts and a landing circle.
  const on = (P, Q, s, w) => { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), a = [(Q[0] - P[0]) / l, (Q[1] - P[1]) / l]; return [P[0] + a[0] * s - a[1] * w, P[1] + a[1] * s + a[0] * w]; };
  for (const s of [12, 21, 30, 52, 61]) { const r = [[s, 5], [s + 6, 5], [s + 6, 11], [s, 11]].map(q => on(K, M, ...q)); prism(b, r, t1 + .1, t1 + 2.8, 0xa3aaa9, { top: 0x737c7d }); const c = on(K, M, s + 3, 8); lathe(b, c[0], c[1], [[2, t1 + 2.8], [1.8, t1 + 3.3], [1.5, t1 + 3.1]], 0x8d9596, { sides: 9 }); }
  // Seen in public aerial imagery (compared by eye, nothing stored): square brown landing deck in the middle,
  // white louvred roof beside it, long grey plant roof on the south slab, brown terrace at the north-east end.
  { const m = LINK.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]), l = Math.hypot(M[0] - K[0], M[1] - K[1]), u = [(M[0] - K[0]) / l, (M[1] - K[1]) / l];
    const R = (s0, s1, w0, w1) => [[s0, w0], [s1, w0], [s1, w1], [s0, w1]].map(([x, w]) => [m[0] + u[0] * x - u[1] * w, m[1] + u[1] * x + u[0] * w]), y = t3 + 6.6;
    prism(b, R(-1.5, 12.5, -7, 7), y - .5, y, WHITE, { top: 0x9c6f58, bottom: 0x7d8482 }); for (const [x, w] of [[0, -5.5], [11, -5.5], [0, 5.5], [11, 5.5], [5.5, 0]]) prism(b, R(x - .3, x + .3, w - .3, w + .3), t3 + 4, y - .5, STEEL);
    const pt = r => Array.from({ length: 20 }, (_, k) => { const a = k / 20 * 6.2832; return [m[0] + u[0] * 5.5 + Math.cos(a) * r, m[1] + u[1] * 5.5 + Math.sin(a) * r]; }); slab(b, pt(4), y + .03, 0xd8d2b4, { holes: [pt(3.5)] }); slab(b, R(-1, 12, -6.5, 6.5), y + .02, 0xd8d6d0, { holes: [R(-.7, 11.7, -6.2, 6.2)] });
    for (const x of [4, 6.4]) slab(b, R(x, x + .5, -1.8, 1.8), y + .03, 0xd8d2b4); slab(b, R(4.5, 6.4, -.25, .25), y + .03, 0xd8d2b4);
    prism(b, R(-14.5, -2, -4.6, 4.6), t3 + 4, t3 + 5.6, WHITE); for (let k = 0; k < 5; k++) slab(b, R(-12.6 + k * 2.1, -11.6 + k * 2.1, -2.6, 2.6), t3 + 5.64, 0x3a4247);
    const q = (s0, s1, w0, w1) => [[s0, w0], [s1, w0], [s1, w1], [s0, w1]].map(v => on(G, D, ...v)), sl = Math.hypot(D[0] - G[0], D[1] - G[1]); prism(b, q(7, sl - 15, 4.4, 9.6), t2 + .1, t2 + 3, 0x9a9d9b, { top: 0x85898a }); for (let k = 0; k < 7; k++) prism(d, q(10 + k * 6, 13 + k * 6, 5.4, 8.6), t2 + 3, t2 + 3.5, 0xa3aaa9);
    slab(b, q(sl - 13, sl - 2, 2, 11.5), t2 + .16, 0x93735b); slab(b, [[K, M, 66, 3], [K, M, 72, 3], [K, M, 72, 12], [K, M, 66, 12]].map(v => on(...v)), t1 + .16, 0x93735b); }
  {
    const [p, q] = [on(G, D, 8, 8), on(G, D, 60, 8)]; for (const [k, h] of [[p, 9], [q, 5]]) tube(b, [[k[0], t2, k[1]], [k[0], t2 + h, k[1]]], .12, WHITE, { sides: 5 }); }
  // Two-storey base: stone piers, tall shop glass, sign band left blank, glass canopies at both core recesses.
  walls(CENTUM_PLAN, (e, i) => {
    e.quad(b, 0, e.len, -3, .5, .04, 0x7d786f); e.quad(b, 0, e.len, .5, BASE - .3, -.02, 0x3c515d, GLASS);
    const n = Math.max(1, Math.round(e.len / 7.2)), w = e.len / n;
    for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .45, Math.max(.45, c * w)); e.bar(b, s - .45, s + .45, -3, BASE - .3, 0, .42, STONE); }
    e.bar(b, 0, e.len, 4.5, 5.4, 0, .3, 0xa8a59c); e.bar(b, 0, e.len, BASE - .9, BASE - .3, 0, .6, WHITE);
    if (e.len < 8) return;
    for (let c = 0; c < n; c++) {
      const s0 = c * w + .75, s1 = (c + 1) * w - .75, lit = (c * 3 + i) % 4 === 0;
      if (lit) e.quad(b, s0, s1, .6, 4.4, .02, 0xb9aa8c, GLOW);
      for (let k = 1; k < 4; k++) { const s = s0 + (s1 - s0) * k / 4; e.bar(d, s - .04, s + .04, .5, 4.5, 0, .12, DARK); e.bar(d, s - .04, s + .04, 5.4, BASE - .9, 0, .12, DARK); }
      e.bar(d, s0, s1, 2.7, 2.8, 0, .12, DARK); e.bar(d, s0, s1, .5, .62, 0, .12, DARK);
      if (c % 3 === 1) e.bar(b, s0 - .2, s1 + .2, 3.15, 3.3, 0, 1.5, 0x5e6a70);
    }
  });
  for (const [P, Q, V] of [[I, H, [-.831, .556]], [B, C, [.831, -.556]]]) {
    const p = (k, o, y) => [P[0] + (Q[0] - P[0]) * k + V[0] * o, y, P[1] + (Q[1] - P[1]) * k + V[1] * o];
    const at = (k0, k1, o0, o1, y0, y1, hex, m) => prism(b, [p(k0, o0), p(k1, o0), p(k1, o1), p(k0, o1)].map(q => [q[0], q[2]]), y0, y1, hex, { bucket: m, bottom: hex });
    at(.08, .92, 0, 8, 4.5, 4.75, WHITE); at(.12, .88, 6.6, 6.75, 4.42, 4.5, 0xe9d9b6, GLOW);
    for (const k of [.14, .86]) { const q = p(k, 7.4, 0); tube(b, [[q[0], -2, q[2]], [q[0], 4.5, q[2]]], .18, STEEL, { sides: 6 }); }
    at(.24, .76, .02, .3, 0, 3.4, 0x2f3d46); at(.28, .72, .3, .33, .1, 3.2, 0xb9aa8c, GLOW);
    at(.05, .95, 0, 9, -2, .12, 0xaaa69c); for (const k of [.4, .5, .6]) { const q = p(k, .4, 0); ribbon(d, [[q[0], .1, q[2]], [q[0], 3.2, q[2]]], .08, DARK, { across: [.556, 0, .831] }); }
  }
  return { L, coll: [{ pts: CENTUM_PLAN, h: +t1.toFixed(1) }] };
}
