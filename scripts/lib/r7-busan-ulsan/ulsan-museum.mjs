// Ulsan Museum in Ulsan Grand Park: a stone wall with carved whales and deer facing the forecourt, a long metal
// box thrust out over the entrance, and a grass roof with two courts that runs into the hill.
// Published: 2011, 16.4 m high, granite and stainless sheet: https://www.jungle.co.kr/magazine/7415 .
// Outline, box, courts and roof panels from aerial views beside the OSM footprint (ODbL); the front from visitor
// photos (Korea Tourism Organization), looked at only. Estimated: wall and box heights within the published total,
// the chosen carved figures, court interiors, the east terraces.
import { createLeveled, edge, ribbon, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { tone } from './kit.mjs';
import { grow, range, ringWall } from './shared.mjs';

const OX = 8, OZ = -20, G = [0xa8a5a0, 0x9c9995, 0xb0ada7, 0xa3a09c], METAL = 0xb4babc, GRASS = 0x85775a;
const p = (x, z) => [x - OX, z - OZ];
const T = 12.4;

/** Stone face in long courses of slightly different greys, dirtier at the foot. */
function stone({ b, d }, e, s0, s1, y0, y1, k = 0) {
  const n = Math.max(1, Math.round((y1 - y0) / 1.55));
  for (const i of range(n)) { const a = y0 + (y1 - y0) * i / n, c = y0 + (y1 - y0) * (i + 1) / n; e.quad(b, s0, s1, a, c, 0, tone(G[(i * 3 + k) % 4], a < .8 ? .88 : 1)); for (const j of [0, 1, 2]) { const y = a + (c - a) * j / 3; e.quad(d, s0, s1, y, y + .035, .012, 0x7f7c78); } for (let s = s0 + 1 + (i * 1.7) % 2.4; s < s1; s += 4.8) e.quad(d, s, s + .03, a, a + (c - a) / 3, .013, 0x7f7c78); }
}
/** Pecked figures: whales, deer and a boat as flat dark outlines on the wall. */
const WHALE = [[-1, 0], [-.6, .28], [0, .36], [.6, .16], [.95, .3], [1.05, 0], [.95, -.26], [.6, -.08], [0, -.3], [-.6, -.24]], DEER = [[-.8, .1], [-.55, .32], [.35, .3], [.55, .7], [.75, .66], [.62, .1], [.5, -.6], [.38, -.6], [.35, 0], [-.45, 0], [-.55, -.6], [-.68, -.6]], BOAT = [[-1, .25], [-.7, -.1], [.7, -.1], [1, .25], [.6, .08], [-.6, .08]];
function figure(to, e, s, y, r, shape, a, hex) {
  const c = Math.cos(a), q = Math.sin(a), f = shape.map(([u, v]) => e.p(s + (u * c - v * q) * r, y + (u * q + v * c) * r, .02)), n = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]), m = shape.length;
  for (let i = 1; i < m - 1; i++) { const j = i % 2 ? (i + 1) / 2 : m - i / 2, k = i % 2 ? m - (i + 1) / 2 : i / 2 + 1, o = i % 2 ? m - (i - 1) / 2 : i / 2; to.pushTri(0, f[j % m], f[k % m], f[o % m], hex, n); }
}

export function build() {
  const L = createLeveled({ flat: true, seed: 72, emissive: [1, .85, .62], matte: { rough: .8, metal: .02 } }), { b, d } = L;
  const ring = [p(-17, -60), p(36, -32.1), p(33, 14), p(29.5, 46), p(28, 61), p(-41, 46), p(-31, 5)];
  const e = i => edge(ring[i], ring[(i + 1) % 7], 1), F = e(0), S1 = 56, S0 = 27.5, S2 = 41.5; // entrance between S0 and S2, wall from the west end
  // Front: courses either side of the entrance recess and over it.
  stone(L, F, 0, S0, -2.5, T); stone(L, F, S2, F.len, -2.5, T, 1); stone(L, F, S0, S2, 4.8, T, 2);
  const q = (s0, o0, s1, o1, y0, y1, hex, bk = 0) => b.pushQuad(bk, F.p(s0, y0, o0), F.p(s1, y0, o1), F.p(s1, y1, o1), F.p(s0, y1, o0), hex);
  q(S0, 0, S0 + .01, -5, -.3, 4.8, tone(G[0], .8)); q(S2, 0, S2 - .01, -5, -.3, 4.8, tone(G[1], .8)); F.quad(b, S0, S2, 0, 4.8, -5, 0x64757b, GLASS); F.quad(b, S0 + 4.6, S0 + 9.4, .05, 2.7, -4.95, 0xbfb08a, GLOW);
  b.pushQuad(0, F.p(S0, 4.8, 0), F.p(S0, 4.8, -5), F.p(S2, 4.8, -5), F.p(S2, 4.8, 0), 0x77767a, [0, -1, 0]); b.pushQuad(0, F.p(S0, .02, .6), F.p(S0, .02, -5), F.p(S2, .02, -5), F.p(S2, .02, .6), 0x9a968e, [0, 1, 0]);
  for (let s = S0 + 1.55; s < S2; s += 1.55) F.quad(b, s - .05, s + .05, 0, 4.8, -4.93, 0xc3c7c8); F.quad(b, S0, S2, 2.8, 2.95, -4.92, 0xc3c7c8);
  F.quad(d, S0, S2, 4.8, 5, .03, 0x6e6c69);
  // Carving: a cluster in the western half, a few slots over the door.
  const rnd = (() => { let a = 5; return () => (a = (a * 1103515245 + 12345) % 2147483648) / 2147483648; })();
  for (const i of range(46)) { const u = rnd() + rnd() - 1, v = rnd() * 2 - 1, s = 11.5 + u * 8.2, y = 6.9 + v * 3.9 * (1 - Math.abs(u) * .45); figure(i % 2 ? b : d, F, s, y, .55 + rnd() * .7, [WHALE, DEER, WHALE, BOAT][i % 4], i % 4 % 2 ? (rnd() - .5) * .5 : 1.57 + (rnd() - .5) * 1.4, i % 3 ? 0x676462 : 0x75726f); }
  for (const i of range(7)) { const s = S0 - 1 + i * 2.1; F.quad(d, s, s + 1.1, 6 + (i % 3) * .55, 6.12 + (i % 3) * .55, .02, 0x625f5d); }
  // Other sides, buried more and more by the hill.
  for (const i of [1, 2, 3]) { const g = e(i); stone(L, g, 0, g.len, -3, T, i); if (i < 3) for (let s = 5; s < g.len - 4; s += 7.4) { g.quad(b, s, s + 2.6, 2.4, 6.2, .02, 0x566870, i + (s > 20) === 1 ? GLOW : GLASS); g.quad(d, s + 1.25, s + 1.35, 2.4, 6.2, .04, 0xb9bdbd); } }
  for (const i of [4, 5]) { const g = e(i); g.quad(b, 0, g.len, 0, T, 0, 0x9d9a92); for (const y of [8.5, 10, 11.4]) g.quad(d, 0, g.len, y, y + .05, .012, 0x827f79); }
  // West side: a free pale wall standing beside the roof.
  { const g = e(6); g.quad(b, 0, g.len, -2, T + .9, 1.1, 0xc9c8c4); g.quad(b, 0, g.len, T - .4, T + .9, .1, 0xbdbcb8); b.pushQuad(0, g.p(0, T + .9, 1.1), g.p(g.len, T + .9, 1.1), g.p(g.len, T + .9, .1), g.p(0, T + .9, .1), 0xd3d2ce, [0, 1, 0]); for (const s of [0, g.len]) b.pushQuad(0, g.p(s, -2, 1.1), g.p(s, T + .9, 1.1), g.p(s, T + .9, .1), g.p(s, -2, .1), 0xbdbcb8); for (let s = 3; s < g.len; s += 3) g.quad(d, s, s + .04, -2, T + .9, 1.115, 0x9c9b97); }
  // Grass roof with a stone rim, courts and the winding path.
  const cA = [p(-2, -15), p(17, -9.6), p(15.2, 4), p(-4.6, -1.4)], cB = [p(-10, 6), p(15, 12), p(11.4, 44), p(-16.6, 38)], inn = grow(ring, -.9);
  slab(b, inn, T, GRASS, { holes: [cA, cB].map(r => grow(r, .7)) }); slab(b, ring, T + .35, 0xaeaaa2, { holes: [inn] }); ringWall(b, ring, T, T + .35, 0x9e9b95); ringWall(b, inn.slice().reverse(), T, T + .35, 0x8f8c86);
  for (const [k, c] of [cA, cB].entries()) {
    const o = grow(c, .7), y0 = k ? 1.5 : 1.8; ringWall(b, o, T, T + .8, 0xaeaaa2); slab(b, o, T + .8, 0xc0bcb3, { holes: [c] }); slab(b, c, y0, k ? 0x8d8a63 : 0x8f8c84);
    c.forEach((v, i) => { const g = edge(v, c[(i + 1) % 4], -1); g.quad(b, 0, g.len, 6.6, T + .8, 0, 0x99968f); g.quad(b, 0, g.len, y0, 6.6, .02, 0x4f6269, GLASS); g.quad(b, 0, g.len, 6.3, 6.7, .05, 0xb5b5b0); for (let s = 2.4; s < g.len; s += 2.4) g.quad(d, s - .05, s + .05, y0, 6.3, .06, 0xaeb2b2); });
  }
  slab(b, [p(-6, 14), p(4, 16), p(9, 20), p(5, 25), p(-1, 30), p(-6, 28), p(-2, 21)], 1.55, 0xb9b4a8);
  const path = [[-9, -19], [-11, -9], [-19, 1], [-26, 14], [-25, 28], [-21, 42], [-24, 50]]; for (let i = 0; i + 1 < path.length; i++) ribbon(b, [path[i], path[i + 1]].map(([x, z]) => { const v = p(x, z); return [v[0], T + .04, v[1]]; }), 1, 0xb5a98e, { across: [.95, 0, .3] });
  // Three dark panel banks facing south on the roof.
  for (const k of [0, 1, 2]) { const z = -43 + k * 8.2, x = -16 - k * 1.1, at = (u, v, y) => { const q0 = p(x + u * 30.5 - v * 1.1, z + u * 6.4 + v * 5.2); return [q0[0], y, q0[1]]; };
    b.pushQuad(0, at(0, 0, T + 1.9), at(1, 0, T + 1.9), at(1, 1, T + .7), at(0, 1, T + .7), 0x34434a, [0, 1, .4]); b.pushQuad(0, at(0, 0, T + 1.9), at(1, 0, T + 1.9), at(1, .02, T), at(0, .02, T), 0x7f8486, [0, 0, -1]); for (const u of [0, 1]) b.pushTri(0, at(u, 0, T + 1.9), at(u, 1, T + .7), at(u, 0, T), 0x7f8486);
    for (let u = .05; u < 1; u += .05) ribbon(d, [at(u, 0, T + 1.95), at(u, 1, T + .75)], .12, 0x8f979a, { across: [1, 0, .2] }); }
  // Metal box: glazed north end in a deep frame, plain long sides with sheet joints.
  const B = [p(21, -42.5), p(36.4, -41.5), p(29.4, 43.5), p(14.6, 42.5)], y0 = 6.9, y1 = 16.4; slab(b, B, y0, 0x8d9294, { down: true }); slab(b, B, y1, 0x8a9ca6);
  [0, 1, 2, 3].forEach(i => { const g = edge(B[i], B[(i + 1) % 4], 1);
    if (!i) { for (const [a, c, u, v] of [[0, g.len, y0, y0 + .9], [0, g.len, y1 - 1, y1], [0, .7, y0 + .9, y1 - 1], [g.len - .7, g.len, y0 + .9, y1 - 1]]) g.quad(b, a, c, u, v, 0, 0xc4c9ca); g.quad(b, .7, g.len - .7, y0 + .9, y1 - 1, -1.6, 0x4a5c66, GLASS); g.quad(b, 6, 9.5, y0 + 1.1, y0 + 3.6, -1.57, 0xb5a987, GLOW);
      b.pushQuad(0, g.p(.7, y1 - 1, 0), g.p(g.len - .7, y1 - 1, 0), g.p(g.len - .7, y1 - 1, -1.6), g.p(.7, y1 - 1, -1.6), 0x9ba1a3, [0, -1, 0]); b.pushQuad(0, g.p(.7, y0 + .9, 0), g.p(g.len - .7, y0 + .9, 0), g.p(g.len - .7, y0 + .9, -1.6), g.p(.7, y0 + .9, -1.6), 0xb9bebf, [0, 1, 0]); for (const s of [.7, g.len - .7]) b.pushQuad(0, g.p(s, y0 + .9, 0), g.p(s, y1 - 1, 0), g.p(s, y1 - 1, -1.6), g.p(s, y0 + .9, -1.6), 0xa9afb1);
      for (let k = 1; k < 8; k++) g.quad(b, .7 + k * (g.len - 1.4) / 8 - .05, .7 + k * (g.len - 1.4) / 8 + .05, y0 + .9, y1 - 1, -1.52, 0xb4babb); g.quad(b, .7, g.len - .7, y0 + 4, y0 + 4.25, -1.5, 0xb4babb); }
    else { g.quad(b, 0, g.len, y0, y1, 0, METAL); for (let s = 1.6; s < g.len; s += 1.6) g.quad(d, s, s + .04, y0, y1, .015, 0x959c9f); for (const y of [y0 + 3.1, y0 + 6.2]) g.quad(d, 0, g.len, y, y + .04, .015, 0x959c9f); if (i === 1) { g.quad(b, 14, 46, y0 + 2.4, y0 + 4.6, .02, 0x50626b, GLASS); for (let s = 14; s <= 46; s += 2) g.quad(d, s - .05, s + .05, y0 + 2.4, y0 + 4.6, .04, 0xb4babb); } } });
  for (let s = 2; s < 84; s += 3) { const u = s / 85, l = [B[0][0] + (B[3][0] - B[0][0]) * u, B[0][1] + (B[3][1] - B[0][1]) * u], r = [B[1][0] + (B[2][0] - B[1][0]) * u, B[1][1] + (B[2][1] - B[1][1]) * u]; ribbon(d, [[l[0], y1 + .03, l[1]], [r[0], y1 + .03, r[1]]], .1, 0x74868f, { across: [0, 0, 1] }); }
  // Roof exit at the south end and the low stone terraces on the east side.
  { const g = [p(17, 45.5), p(29, 46.5), p(27.4, 58.5), p(16, 57)]; ringWall(b, g, T, T + 3, 0xc4c3be); slab(b, g, T + 3, 0x5a666a); for (const i of range(6)) { const u = (i + .5) / 6; ribbon(d, [[g[0][0] + (g[3][0] - g[0][0]) * u, T + 3.05, g[0][1] + (g[3][1] - g[0][1]) * u], [g[1][0] + (g[2][0] - g[1][0]) * u, T + 3.05, g[1][1] + (g[2][1] - g[1][1]) * u]], .4, 0x8b9699, { across: [0, 0, 1] }); } }
  for (const [g, h] of [[[p(35.8, -30), p(52, -28), p(41.5, -11.5), p(34.8, -11)], 5.6], [[p(34.8, -11), p(46.5, -11), p(39, 4), p(56, 22), p(55, 25), p(33.4, 14)], 3.4]]) { g.forEach((v, i) => { const w = edge(v, g[(i + 1) % g.length], 1); stone(L, w, 0, w.len, -3, h, i); }); slab(b, g, h, h > 4 ? 0xb9b6ae : GRASS); }
  return L;
}
