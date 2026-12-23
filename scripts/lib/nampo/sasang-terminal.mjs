// Busan Seobu (west) intercity bus terminal at Sasang crossing. Mapped many-sided plan about 68 by 72 m, 23.5 m high.
// Ticket hall and boarding gates on the ground floor, four shop floors above.
import { GLASS, GLOW, addStrut, slab, tube, walls, edge } from '../leveled-kit.mjs';
import { WHITE, STEEL, prism, lamp, offsetRing, frame } from './common.mjs';
import { bandGrid } from './punched.mjs';
import { lettering } from './jamo.mjs';

export const PLAN = [[5.5, -36], [33.6, -13.4], [31.6, -4.6], [34.6, -4.3], [31.3, 15.4], [28.1, 15.4], [27.8, 23.3], [-6.1, 36.2], [-33.7, 12.5], [-27.8, -24.2], [-23.8, -25.5]];
const G = 5.6, H = 22.4, FL = (H - G) / 4, IVORY = 0xcbc7bc, TILE = 0xb5b2a8, BLUE = 0x3b6488, GREY = 0x9aa0a2, SHOP = [0x8f6358, 0x5a7573, 0xa38a5e, 0x65738a, 0x7b8468];
/** Gate canopy outlines beside the south-west and west walls. */
export const GATES = [7, 8].map(i => { const e = edge(PLAN[i], PLAN[(i + 1) % 11], 1), k = i === 7 ? [1.5, e.len] : [0, e.len - 1.5]; return { e, s0: k[0], s1: k[1] }; });

export function build(L) {
  const { b, d } = L, ys = Array.from({ length: 5 }, (_, i) => G + i * FL);
  prism(b, PLAN, -5, .2, 0x98958c, { roof: null });
  walls(PLAN, (e, i) => {
    const front = i === 6, gate = i === 7 || i === 8, big = e.len > 25;
    // Upper shop floors
    if (big) {
      const n = Math.round(e.len / 3.6);
      if (front) { // framed glass centre between tiled ends
        const a = 7, z = e.len - 7; for (const [p, q] of [[0, a], [z, e.len]]) { e.quad(b, p, q, G, H, 0, IVORY); for (let y = G + 1.4; y < H; y += 1.4) e.quad(d, p, q, y, y + .04, .02, 0xa9a598); for (let f = 0; f < 4; f++) { e.quad(b, p + 2.4, q - 2.4, ys[f] + 1.2, ys[f] + 3.1, .05, f === 2 ? 0x6f6b5c : 0x4b606a, f === 2 ? GLOW : GLASS); e.quad(d, p + 3.46, p + 3.54, ys[f] + 1.2, ys[f] + 3.1, .08, 0xc4c7c5); } }
        const c = 8, w = (z - a) / c; for (let f = 0; f < 4; f++) for (let k = 0; k < c; k++) { const on = (k * 3 + f * 5) % 7 === 0; e.quad(b, a + k * w, a + (k + 1) * w, ys[f], ys[f + 1], .5, on ? 0x6f6b5c : [0x55707b, 0x5f7a85, 0x4e6872][(k + f * 2) % 3], on ? GLOW : GLASS); e.quad(d, a + k * w, a + (k + 1) * w, ys[f] + 1.3, ys[f] + 1.36, .56, 0xb9bdbc); }
        for (let k = 0; k <= c; k++) e.bar(b, Math.max(a, a + k * w - .07), Math.min(z, a + k * w + .07), G, H, .4, .66, 0xc4c7c5); for (let f = 0; f <= 4; f++) e.bar(b, a, z, ys[f] - .2, ys[f] + .25, 0, .7, WHITE); for (const s of [a - .7, z]) e.bar(b, s, s + .7, G - .2, H + .3, 0, 1, WHITE);
      } else bandGrid(L, e, { ys, n, band: gate ? .5 : .56, wall: IVORY, pier: TILE, pierW: .55, pierOut: .18, every: 2, lit: (k, f) => (k * 5 + f * 3 + i) % 11 < 2 });
    } else { e.quad(b, 0, e.len, G, H, 0, i === 3 ? TILE : IVORY); if (e.len > 12) { for (let f = 0; f < 4; f++) { const n = 5, w = (e.len - 3) / n; for (let k = 0; k < n; k++) e.quad(b, 1.5 + k * w + .06, 1.5 + (k + 1) * w - .06, ys[f] + 1.5, ys[f] + 3.5, .05, (k + f) % 5 === 0 ? 0x6f6b5c : 0x4b606a, (k + f) % 5 === 0 ? GLOW : GLASS); } } for (let y = G + 1.4; y < H; y += 1.4) e.quad(d, 0, e.len, y, y + .04, .02, 0xa19d92); }
    e.bar(b, 0, e.len, H, H + 1.1, -.3, .3, IVORY); e.bar(b, 0, e.len, H + 1.1, H + 1.25, -.35, .4, GREY);
    // Ground floor: ticket hall glass, shop fronts with blank sign boards
    if (!big) { e.quad(b, 0, e.len, .2, G, 0, TILE); if (e.len > 12) { e.quad(b, 2, e.len - 2, .3, 3.4, .06, 0x3f5560, GLASS); for (let s = 2; s < e.len - 1.9; s += (e.len - 4) / 6) e.quad(b, s - .05, s + .05, .3, 3.4, .1, GREY); e.bar(b, 1.8, e.len - 1.8, 3.6, 4.6, 0, .25, SHOP[1]); } else if (e.len > 6) { e.quad(b, 1.5, e.len - 1.5, .3, 2.9, .06, 0x6c7375); } return; }
    const n = Math.round(e.len / 5.2), w = e.len / n, dep = gate ? -1.2 : -.6;
    for (let k = 0; k < n; k++) {
      const a = k * w + .7, z = (k + 1) * w, on = (k * 2 + i) % 5 === 1;
      e.bar(b, k * w, a, .2, G, dep, .04, TILE); e.quad(b, a, z, .2, 3.7, dep, on ? 0x6f6b5c : 0x41565f, on ? GLOW : GLASS); e.quad(b, a, z, 3.7, G, gate ? -.05 : dep + .3, 0xb9b6ac);
      for (const t of [.25, .5, .75]) e.quad(t === .5 ? b : d, a + (z - a) * t - .04, a + (z - a) * t + .04, .2, 3.7, dep + .06, 0xb4b9ba); e.quad(b, a, z, 2.6, 2.7, dep + .07, 0xb4b9ba);
      if (!gate && !front) e.bar(b, a + .2, z - .2, 4, 5.1, dep + .3, .1, SHOP[(k + i) % 5]);
      if (!gate) { e.bar(d, a, z, 3.72, 3.85, dep, 1.1, SHOP[(k * 2 + i) % 5]); }
      if (gate) { e.quad(d, a + (z - a) * .5 - .95, a + (z - a) * .5 + .95, .22, 2.58, dep + .09, 0x56707b, GLASS); }
    }
    e.bar(b, 0, e.len, G - .25, G, 0, .22, WHITE);
  });
  slab(b, PLAN, H + .05, 0x95958f);
  // Front canopy and entrance steps
  { const e = edge(PLAN[6], PLAN[7], 1), m = e.len / 2;
    e.bar(b, 5, e.len - 5, 4.1, 4.9, 0, 5.2, 0xd0cec6); e.bar(b, 4.95, e.len - 4.95, 4.3, 4.72, 5.2, 5.35, BLUE); for (const s of [6.5, m - 5, m + 5, e.len - 6.5]) { const p = e.p(s, 0, 4.5); tube(b, [[p[0], -4, p[2]], [p[0], 4.1, p[2]]], .22, WHITE, { sides: 8 }); }
    for (let s = 7; s < e.len - 7; s += 3.4) b.pushQuad(GLOW, e.p(s, 4.08, 2.2), e.p(s + 1.9, 4.08, 2.2), e.p(s + 1.9, 4.08, 2.55), e.p(s, 4.08, 2.55), 0x9a968a, [0, -1, 0]);
    e.bar(b, 1, e.len - 1, -4, .2, 0, 5.6, 0xa5a197); for (let s = 3; s < e.len - 2; s += 2.4) d.pushQuad(0, e.p(s, .215, 0), e.p(s + .05, .215, 0), e.p(s + .05, .215, 5.5), e.p(s, .215, 5.5), 0x85817a, [0, 1, 0]);
    d.pushQuad(0, e.p(2, .22, 4.6), e.p(e.len - 2, .22, 4.6), e.p(e.len - 2, .22, 4.9), e.p(2, .22, 4.9), 0xb99a45, [0, 1, 0]);
    for (const s of [9, 25]) { e.bar(d, s, s + 2.6, .62, .72, 1, 1.5, 0x8a775f); for (const q of [.2, 2.3]) e.bar(d, s + q, s + q + .1, .2, .62, 1.05, 1.45, 0x50575a); }
    for (const s of [2, e.len - 2]) { const p = e.p(s, 0, 7); lamp(d, p[0], p[2], 0, 5); }
    const sign = (g, y, size) => { const c = g.len / 2, W = size * 1.2 * 9 / 2 + .6; g.bar(b, c - W, c + W, y - .35, y - .12, -.9, -.6, GREY); g.bar(d, c - W, c + W, y + size + .1, y + size + .25, -.9, -.7, GREY); for (let s = c - W; s <= c + W; s += W / 3) { addStrut(b, g.p(s, H, -.95), g.p(s, y + size, -.95), .08, GREY); addStrut(d, g.p(s, H, -3.4), g.p(s, y + size * .8, -.95), .06, GREY); }
      const q = [g.p(1, 0, 0), g.p(0, 0, 0)].reduce((u, v) => [u[0] - v[0], u[2] - v[2]]), o = g.out, k = q[0] * o[2] - q[1] * o[0] > 0 ? 1 : -1; lettering(b, '부산서부버스터미널', size, (x, v) => g.p(c + x * k, y + v, -.55), BLUE, { weight: .15 }); };
    const wo = i => { const g = edge(PLAN[i], PLAN[(i + 1) % 11], 1); g.out = [g.p(0, 0, 1)[0] - g.p(0, 0, 0)[0], 0, g.p(0, 0, 1)[2] - g.p(0, 0, 0)[2]]; return g; };
    sign(wo(6), H + 2, 2.7); sign(wo(0), H + 2, 2.4);
    // Blank hoardings on the tiled ends
    for (const i of [7, 10]) { const g = wo(i); g.bar(b, 3, 10.5, G + 6, G + 15, .15, .5, WHITE); g.quad(b, 3.4, 10.1, G + 6.4, G + 14.6, .53, i === 7 ? SHOP[3] : SHOP[1]); g.quad(b, 3.4, 10.1, G + 6.4, G + 8.6, .56, 0xc9c5b8); }
  }
  // Boarding side: folded canopy, gate posts, numbered plates, benches, bay lines
  GATES.forEach(({ e, s0, s1 }, gi) => {
    const n = 8, w = (s1 - s0) / n, out = 8.6;
    e.bar(b, s0, s1, -4, .22, 0, 5.4, 0xa5a197); e.quad(b, s0, s1, .02, .2, 5.42, 0xb99a45);
    for (let k = 0; k < n; k++) {
      const a = s0 + k * w, m = a + w / 2, c = a + w, y = 4.75, r = .75, o0 = .1;
      for (const [p, yp, q, yq] of [[a, y, m, y + r], [m, y + r, c, y]]) { b.pushQuad(0, e.p(p, yp + .16, o0), e.p(p, yp + .16, out), e.p(q, yq + .16, out), e.p(q, yq + .16, o0), 0xc6c9c7); b.pushQuad(0, e.p(p, yp, o0), e.p(q, yq, o0), e.p(q, yq, out), e.p(p, yp, out), 0xb4b8b6, [0, -1, 0]); b.pushQuad(0, e.p(p, yp - .02, out), e.p(p, yp + .2, out), e.p(q, yq + .2, out), e.p(q, yq - .02, out), BLUE); }
      const t = e.p(a + .2, 0, 4.9); tube(b, [[t[0], -4, t[2]], [t[0], 4.8, t[2]]], .17, WHITE, { sides: 7 }); addStrut(b, e.p(a + .2, 3.7, 4.9), e.p(a + .2, 4.72, 8.2), .07, WHITE);
      e.bar(b, m - .75, m + .75, 3.5, 4.2, 5.1, 5.25, BLUE); addStrut(d, e.p(m, 4.2, 5.17), e.p(m, 5.4, 5.17), .035, STEEL); e.quad(d, m - .25, m + .25, 3.62, 4.08, 5.27, WHITE);
      b.pushQuad(GLOW, e.p(m - .12, y + r - .18, 1), e.p(m + .12, y + r - .18, 1), e.p(m + .12, y + r - .18, 4.6), e.p(m - .12, y + r - .18, 4.6), 0x9a968a, [0, -1, 0]);
      e.bar(d, m - 1, m + 1, .62, .7, 1.7, 2.15, 0x54718a); for (const q of [-.85, .75]) e.bar(d, m + q, m + q + .1, .22, .62, 1.75, 2.1, 0x50575a); e.quad(d, m - 1, m + 1, .8, 1.2, 1.7, 0x54718a);
      for (const q of [-.9, .9]) { const p = e.p(m + q, .22, 4.6); tube(d, [p, [p[0], 1.15, p[2]]], .04, STEEL, { sides: 4 }); } 
    }
    const t = e.p(s1 - .2, 0, 4.9); tube(b, [[t[0], -4, t[2]], [t[0], 4.8, t[2]]], .17, WHITE, { sides: 7 });
  });
  // Six sided pyramid roof over the hall, dark glazed cap in the middle, corner pads and plant on the flat edge.
  // Plan from an aerial view (reference only), height estimated.
  const HX = [[2.5, -22.2], [22.2, -6.3], [17.8, 19.5], [-6.3, 28.5], [-26, 11.8], [-22.5, -14.5]], C0 = [-2.4, 2.9], lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const EV = H + 2.4, AP = H + 9.4, at = (p, t) => { const q = lerp(p, C0, t); return [q[0], EV + (AP - EV) * t, q[1]]; };
  walls(HX, e => { e.quad(b, 0, e.len, H, EV - .35, -.7, 0x8f8b84); const n = Math.round(e.len / 3); for (let k = 0; k < n; k++) e.quad(b, (k + .15) * e.len / n, (k + .85) * e.len / n, H + .6, H + 1.7, -.65, 0x4b606a, GLASS); e.bar(b, 0, e.len, EV - .4, EV, -1.2, .35, 0xcfc6bf); });
  HX.forEach((p, i) => { const q = HX[(i + 1) % 6], T = .885; b.pushQuad(0, at(p, 0), at(p, T), at(q, T), at(q, 0), i === 0 || i === 1 ? 0xcdb3ab : 0xd0bfb8);
    addStrut(b, at(p, 0), at(p, T), .13, 0xdacdc6);
    for (let k = 1; k < 11; k++) { const t = k / 11 * T, a = at(p, t), c = at(q, t); d.pushQuad(0, [a[0], a[1] + .04, a[2]], [c[0], c[1] + .04, c[2]], ...[at(q, t + .006), at(p, t + .006)].map(v => [v[0], v[1] + .04, v[2]]), 0xb39a92); }
    for (let k = 1; k < 9; k++) { const f = lerp(p, q, k / 9), g = at(f, 0), h = at(f, T); d.pushQuad(0, [g[0], g[1] + .04, g[2]], [g[0] + .09, g[1] + .04, g[2]], [h[0] + .05, h[1] + .04, h[2]], [h[0], h[1] + .04, h[2]], 0xbba49c); }
    const cp = [at(p, T), at(q, T)].map(v => [v[0] + (v[0] - C0[0]) * .12, v[1] + .3, v[2] + (v[2] - C0[1]) * .12]); b.pushTri(GLASS, cp[0], [C0[0], AP + .9, C0[1]], cp[1], 0x5b6f73); b.pushQuad(0, at(p, T - .02), cp[0], cp[1], at(q, T - .02), 0x8d9896); });
  for (const [x, z, a, r] of [[-26.5, -17.5, .5, 3.6], [27.5, -10, -.6, 4], [-31, 13.5, -.2, 3.6], [23, 24, .6, 3.2], [4, -29.5, .3, 3.2], [-7.5, 32.5, 0, 2.2]]) { const o = [[-r, -r * .75], [r, -r * .75], [r, r * .75], [-r, r * .75]].map(([u, w]) => [x + u * Math.cos(a) - w * Math.sin(a), z + u * Math.sin(a) + w * Math.cos(a)]); prism(b, o, H, H + 1.9, 0xc9b9aa, { roof: 0xc6ae9c }); }
  const R = frame(13.5, -19.5, .78, .63), box = R.box; // green shed and plant on the north-east strip
  box(b, -6, 5, H, H + 2.2, -4, 2.6, 0x8a9a94, 0); box(b, -6.2, 5.2, H + 2.2, H + 2.35, -4.2, 2.8, 0x4f7468); for (let k = 0; k < 3; k++) box(b, 6.4 + k * 2.6, 8.4 + k * 2.6, H + .3, H + 1.8, -3, -1, 0xa9adac);
}
