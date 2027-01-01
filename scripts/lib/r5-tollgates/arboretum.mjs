// Gyeongnam arboretum: the Forest Museum of 2001, granite walls, three floors over a basement
// (Encyclopedia of Korean Culture E0075257). 19 m tall in OpenStreetMap. Plan from an aerial view
// (viewed only): a curved front block with a dark flat roof, two wings under grey barrel roofs, a round
// glass drum with ribs in the west wing and a small planted court between them.
// Estimated: heights of each part, windows, porch, stair, colours.
import { createLeveled, addBox, addStrut, slab, edge, lathe, placedL, lamp, lampPost, fin, curtain, block, vault, arc, steps, tube, GLASS, GLOW } from '../r7-a0/kit.mjs';

const U = [.295, .955], V = [.955, -.295], P = (c, a, t) => [c[0] + U[0] * a + V[0] * t, c[1] + U[1] * a + V[1] * t];
const OUT = arc(-27, 11.3, 56.5, -1.49, 0, 14), IN = arc(-19.2, 10.5, 32.3, -1.345, -.365, 7);
export const FRONT = [...OUT, [20.5, 12], [15.4, .3], ...[...IN].reverse()];
const W0 = [-29, -23], E0 = [1.5, 4.6], WL = 57, WW = 13.9, EL = 43, EW = 14.4;
const box = (c, l, w) => [P(c, 0, 0), P(c, 0, w), P(c, l, w), P(c, l, 0)];
export const WEST = box(W0, WL, WW), EAST = box(E0, EL, EW), DRUM = [-15.6, -2.6, 11.2];
const G = { stone: 0xbdb7aa, dark: 0x8d867a, cap: 0xcfccc3, glass: 0x4f6874, frame: 0xb4b9b9, metal: 0x9a9d9f, seam: 0x7d8183, deck: 0x59625d };

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .86, .62], seed: 5106 }), { b, d } = L, M = 5;
  // Curved front, three floors, tall glass bays round the entrance.
  const top = block(L, FRONT, { floors: 3, h: 4.1, low: -4, par: .9, wall: G.stone, pier: G.stone, base: G.dark, roof: G.deck, bay: 2.9, band: 1.5, pierW: .5, glass: G.glass, skip: [M - 1, M, M + 1], blank: [14, 15, 16], seed: 2, mull: 1 });
  for (const i of [M - 1, M, M + 1]) { const e = edge(OUT[i], OUT[i + 1], 1), f = e.p(0, 0, 1), o = Math.hypot(f[0] + 27, f[2] - 11.3) > 56.6 ? 1 : -1, q = edge(OUT[i], OUT[i + 1], o); q.quad(b, 0, q.len, -4, .5, .05, G.dark); curtain(L, q, 0, q.len, .5, top - 1.2, { step: 1.5, rows: 6, depth: .15, major: 2, glass: 0x5b7681, frame: G.frame, lit: (c, r) => (c * 3 + r * 2) % 5 === 0 && r < 4 }); q.bar(b, 0, q.len, top - 1.2, top, -.1, .2, G.stone); fin(b, q, -.35, .35, -1, top, 0, .8, G.cap); if (i === M + 1) fin(b, q, q.len - .35, q.len + .35, -1, top, 0, .8, G.cap); }
  tube(b, OUT.map(p => [p[0], top + .95, p[1]]), .16, G.cap, { sides: 4 }); tube(b, IN.map(p => [p[0], top + .95, p[1]]), .14, G.cap, { sides: 4 });
  // Porch and broad steps down to the garden path.
  const m = [(OUT[M][0] + OUT[M + 1][0]) / 2, (OUT[M][1] + OUT[M + 1][1]) / 2], a = Math.atan2(m[1] - 11.3, m[0] + 27), Q = placedL(L, { x: m[0], z: m[1], ry: Math.PI / 2 - a });
  addBox(Q.b, -6, 6, 4.3, 4.75, .2, 6.2, G.cap, 0, { bottom: true }); addBox(Q.b, -5.8, 5.8, 4.12, 4.3, .2, 6, 0x94704f, 0, { bottom: true }); for (const x of [-5, 0, 5]) { addBox(Q.b, x - .22, x + .22, -1, 4.12, 5, 5.44, 0x94704f); for (const s of [-1, 1]) addStrut(Q.d, [x, 3, 5.2], [x + s * 1.2, 4.12, 5.2], .1, 0x94704f); }
  addBox(Q.b, -7, 7, -3, .5, 0, 6.6, 0xaca89d); steps(Q.b, -7, 7, 6.6, .5, 4, 1, 0xa39f94, .36, .15);
  addBox(Q.b, -2.6, 2.6, .5, 3.1, .15, .3, 0xe2d2ae, GLOW); for (const x of [-2.6, -1.3, 0, 1.3, 2.6]) addBox(Q.b, x - .06, x + .06, .5, 3.2, .28, .4, G.frame); addBox(Q.b, -2.8, 2.8, 3.1, 3.3, .1, .45, G.frame); lamp(Q, 0, 4.1, 3, 6, .08, .3);
  for (const x of [-9, 9]) lampPost(Q, x, 9, 4, 0);
  // Rooftop box by the south end and low machines.
  for (const [x, z, w] of [[11.5, -4.5, 1.7], [-7, -32, 1.3], [26, 3, 1.1]]) { const R = placedL(L, { x, z, y: top, ry: .45 }); addBox(R.b, -w, w, -.1, 1.7, -w * 1.5, w * 1.5, 0xb6b8b3); for (let k = 0; k < 4; k++) addBox(R.d, -w + .2, w - .2, .3 + k * .3, .36 + k * .3, w * 1.5, w * 1.5 + .04, 0x7e8380); }
  // Exhibition wings under barrel roofs.
  const wing = (c, l, w, vw, blank) => { const r = box(c, l, w), t = block(L, r, { floors: 2, h: 4.3, low: -4, par: null, wall: G.stone, pier: G.stone, base: G.dark, bay: 4.4, band: 2, pierW: 1.5, glass: G.glass, blank, seed: 4, mull: 2 }); slab(b, r, t, G.cap); vault(L, c, U, V, l, vw, { y0: t + .1, rise: 3.1, hex: G.metal, seam: G.seam, wall: G.stone, step: 2.1 }); return t; };
  const t = wing(W0, WL, WW, 11.4, [0, 1]); wing(E0, EL, EW, EW, [0]);
  { const e = [P(W0, -18.5, WW - .4), P(W0, WL, WW - .4)]; addStrut(b, [e[0][0], t + .4, e[0][1]], [e[1][0], t + .4, e[1][1]], .45, G.cap); }
  // Round glass drum, ribs meeting at a small cap.
  { const [x, z, r] = DRUM, n = 24, y1 = 15.6, y2 = 17.8, p = (i, q) => { const k = i / n * Math.PI * 2; return [x + Math.cos(k) * q, z + Math.sin(k) * q]; };
    lathe(b, x, z, [[r + .1, -4], [r + .1, 1.2]], G.dark, { sides: n }); lathe(b, x, z, [[r, 1.2], [r, 4], [r, 4.4], [r, 8.4]], G.stone, { sides: n });
    for (let i = 0; i < n; i++) { const a = p(i, r), c = p(i + 1, r), k = (i + .5) / n * Math.PI * 2, N = [Math.cos(k), 0, Math.sin(k)], h = p(i, 1.4), g = p(i + 1, 1.4), lit = i % 7 === 3; b.pushQuad(lit ? GLOW : GLASS, [a[0], 8.4, a[1]], [c[0], 8.4, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], lit ? 0x9fb0b0 : 0x5f7a83, N); b.pushQuad(GLASS, [a[0], y1, a[1]], [c[0], y1, c[1]], [g[0], y2, g[1]], [h[0], y2, h[1]], 0x93a3a5, [0, 1, 0]); if (i % 2 === 0) addStrut(b, [a[0], y1 + .1, a[1]], [h[0], y2 + .1, h[1]], .22, G.cap); tube(i % 2 ? d : b, [[a[0], 8.4, a[1]], [a[0], y1, a[1]]], .1, G.frame, { sides: 4 }); if (i % 3 === 1) { const e = edge(a, c, 1), f = e.p(0, 0, 1), o = Math.hypot(f[0] - x, f[2] - z) > r ? 1 : -1, w = edge(a, c, o); w.quad(b, .5, w.len - .5, 1.9, 6.6, .04, G.glass, GLASS); w.bar(d, .4, w.len - .4, 4.1, 4.25, .04, .1, G.frame); w.bar(d, .4, w.len - .4, 1.75, 1.9, 0, .12, G.cap); } }
    lathe(b, x, z, [[r - .1, y1 + .35], [r + .3, y1 + .35], [r + .3, y1 - .25], [r, y1 - .25]], G.cap, { sides: n }); lathe(d, x, z, [[6, 16.8], [6, 17], [5.7, 17.05]], G.cap, { sides: n }); lathe(b, x, z, [[1.7, y2 - .1], [1.7, y2 + .5], [0, y2 + .7]], 0xd6d8d4, { sides: 12 }); }
  // Pale frame over the terrace at the north west end, planted court between the wings.
  for (const w of [2.2, 7.8]) for (const s of [-18.5, -9.5]) { const c = P(W0, s, w); addBox(b, c[0] - .2, c[0] + .2, -2, 4.4, c[1] - .2, c[1] + .2, G.cap); }
  for (const w of [2.2, 7.8]) { const p = P(W0, -19, w), q = P(W0, -.2, w); addStrut(b, [p[0], 4.5, p[1]], [q[0], 4.5, q[1]], .34, G.cap); } for (let k = 0; k < 7; k++) { const p = P(W0, -18.6 + k * 2.9, 1.4), q = P(W0, -18.6 + k * 2.9, 8.6); addStrut(b, [p[0], 4.75, p[1]], [q[0], 4.75, q[1]], .22, G.cap); }
  slab(b, [P(W0, -20, .8), P(W0, -20, 9.4), P(W0, 0, 9.4), P(W0, 0, .8)], .35, 0xa9a498, { bottom: false });
  slab(b, [[-11.5, -20], ...IN.slice(1, 7), [2, 3.5], [-2.5, 6]], .12, 0x8a8462);
  for (const [x, z, s] of [[-6, -14, 1], [-1, -11.5, .8], [3, -6, 1], [-3.5, -7, .7], [0, -2, .8]]) { lathe(b, x, z, [[s, .1], [s * 1.25, s * .8], [s * .7, s * 1.5], [0, s * 1.75]], z % 2 ? 0x5f7048 : 0x6d7a4c, { sides: 7 }); }
  return L;
}
