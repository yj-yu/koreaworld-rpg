// Ski resort base at Wondong-myeon, Yangsan: the bent resort hotel and the long ski house with its three
// gabled halls at the foot of the slope.
// Published: ski resort in the hills at Eosil-ro 1206 (tour listing at info.koreacharts.com/tour/324429).
// Plan and roof form (hotel wings, corner towers, twin mansard strips, three north to south gables, sun
// terrace) compared by eye with public aerial views; the joint outline is also in OpenStreetMap (ODbL).
// Estimated: storeys and heights (from shadow lengths), balconies, windows, colours. No brand lettering.
import { createLeveled, addBox, addStrut, ribbon, slab, walls, edge, tube, GLASS, GLOW } from '../leveled-kit.mjs';

const CREAM = 0xd2c9b4, CREAM2 = 0xc6bca5, WHITE = 0xd8d5cc, ROOF = 0x66706f, ROOF2 = 0x5a6463, OCHRE = 0xc3a878, STONE = 0x9f9587, FLAT = 0x7e8078, DARK = 0x3a4043, STEEL = 0x959ea1, GL = [0x4a606b, 0x546b76, 0x425762], LIT = 0x8f8672;
const m = (x, y) => [(x - 485) * .291, (y - 540) * .291], mix = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t);
// Hotel wings as quads: north west, north east, south east, south west corner at the ground.
export const EAST = [m(122, 536), m(418, 505), m(425, 571), m(150, 602)], WEST = [m(-36, 624), m(110, 541), m(147, 604), m(4, 690)];
export const TOWER = [[m(96, 527), m(140, 520), m(155, 607), m(120, 616)], [m(404, 503), m(452, 498), m(470, 584), m(414, 590)]];
export const HOUSE = { body: [m(550, 424), m(860, 396), m(868, 496), m(558, 524)], halls: [[m(496, 412), m(548, 406), m(562, 556), m(512, 560)], [m(666, 376), m(736, 370), m(745, 508), m(676, 514)], [m(854, 377), m(920, 371), m(934, 524), m(870, 529)]], deck: [m(558, 524), m(868, 496), m(874, 530), m(566, 560)] };

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .78, metal: .04 }, emissive: [1, .77, .46], seed: 55 }), { b, d } = L;
  const P = (p, y) => [p[0], y, p[1]];
  /** Pitched roof over a quad, ridge between the middles of the short ends q0q1 and q3q2. */
  const gable = (q, y, h, over, hex, wallHex) => { const n0 = mix(q[0], q[1], .5), n1 = mix(q[3], q[2], .5), ax = [n1[0] - n0[0], n1[1] - n0[1]], l = Math.hypot(...ax), u = ax.map(v => v / l), v = [q[1][0] - q[0][0], q[1][1] - q[0][1]], w = Math.hypot(...v), s = v.map(x => x / w), k = h / (w / 2), g = (p, a, c) => [p[0] + u[0] * a + s[0] * c, p[1] + u[1] * a + s[1] * c], yo = y - over * k;
    const A = g(n0, -over, 0), B = g(n1, over, 0), E = [[g(q[0], -over, -over), g(q[3], over, -over), -1], [g(q[1], -over, over), g(q[2], over, over), 1]];
    for (const [e, f, o] of E) { const N = [s[0] * o * h, w / 2, s[1] * o * h]; b.pushQuad(0, P(e, yo + .3), P(f, yo + .3), P(B, y + h + .3), P(A, y + h + .3), hex, N); b.pushQuad(0, P(e, yo), P(f, yo), P(f, yo + .3), P(e, yo + .3), WHITE, [s[0] * o, 0, s[1] * o]); b.pushQuad(0, P(e, yo), P(f, yo), P(B, y + h), P(A, y + h), CREAM2, N.map(t => -t));
      for (const [c, r, z] of [[e, A, -1], [f, B, 1]]) b.pushQuad(0, P(c, yo - .15), P(c, yo + .36), P(r, y + h + .36), P(r, y + h - .15), WHITE, [u[0] * z, 0, u[1] * z]);
      const nS = Math.round(l / 2.4); for (let i = 1; i < nS; i++) { const a = mix(e, f, i / nS), c = mix(A, B, i / nS); ribbon(d, [P(a, yo + .34), P(c, y + h + .34)], .08, ROOF2, { across: [u[0], 0, u[1]] }); } }
    for (const [a, c, r, z] of [[q[0], q[1], n0, -1], [q[3], q[2], n1, 1]]) b.pushTri(0, P(a, y), P(c, y), P(r, y + h), wallHex, [u[0] * z, 0, u[1] * z]);
    return { u, s, n0, n1 }; };

  // ---- Hotel: thirteen floors, balconies to the slope (south), plain window rows to the car park (north).
  const Y = 1.5, FL = 2.9, NF = 12, TOP = Y + 4 + NF * FL;
  const wing = (q, skip, seed) => {
    walls(q, (e, i) => {
      if (skip.includes(i)) return; const n = Math.round(e.len / 4.1), w = e.len / n, south = i === 2;
      e.quad(b, 0, e.len, -9, Y + .6, .05, STONE); e.quad(b, 0, e.len, Y + .6, TOP, 0, i % 2 ? CREAM2 : CREAM);
      for (let k = 0; k < n; k++) { const on = (k * 5 + seed) % 7 === 0; e.quad(b, k * w + .35, k * w + w - .35, Y + .7, Y + 3.5, .04, on ? LIT : GL[k % 3], on ? GLOW : GLASS); }
      e.bar(b, 0, e.len, Y + 3.6, Y + 4.1, 0, south ? 1.5 : .35, WHITE);
      for (let f = 0; f < NF; f++) { const y = Y + 4 + f * FL;
        if (south) { // recessed doors behind a continuous balcony, divided bay by bay
          for (let k = 0; k < n; k += 2) { const on = (k * 3 + f * 5 + seed) % 11 === 0; e.quad(b, k * w + .3, Math.min(n, k + 2) * w - .3, y + .12, y + 2.35, .03, on ? LIT : GL[(k + f * 2) % 3], on ? GLOW : GLASS); }
          b.pushQuad(0, e.p(0, y + .1, 0), e.p(0, y + .1, 1.35), e.p(e.len, y + .1, 1.35), e.p(e.len, y + .1, 0), 0xb9b3a4, [0, 1, 0]); e.quad(b, 0, e.len, y - .12, y + .95, 1.35, WHITE); b.pushQuad(0, e.p(0, y - .12, 0), e.p(0, y - .12, 1.35), e.p(e.len, y - .12, 1.35), e.p(e.len, y - .12, 0), CREAM2, [0, -1, 0]);
          e.quad(d, 0, e.len, y + .2, y + .75, 1.37, 0xaeb7b6);
          if (f < 6) for (let k = 0; k < n; k++) e.quad(d, k * w + w / 2 - .05, k * w + w / 2 + .05, y + .12, y + 2.35, .06, WHITE);
        } else for (let k = 0; k < n; k++) { const on = (k * 7 + f * 3 + seed) % 13 === 0; e.quad(b, k * w + .9, k * w + w - .9, y + .8, y + 2.25, .03, on ? LIT : GL[(k + f) % 3], on ? GLOW : GLASS); if (f % 2) e.quad(d, k * w + .8, k * w + w - .8, y + .68, y + .8, .05, WHITE); }
      }
      if (south) for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .2, k * w); e.quad(b, s, s + .2, Y + 4, TOP - .6, 1.4, WHITE); b.pushQuad(0, e.p(s + .1, Y + 4, 0), e.p(s + .1, TOP - .6, 0), e.p(s + .1, TOP - .6, 1.38), e.p(s + .1, Y + 4, 1.38), CREAM2); }
      e.bar(b, 0, e.len, TOP - .6, TOP, 0, south ? 1.9 : .8, WHITE);
      // Mansard strip along this side, steep outside, low wall behind, with small dormers on the south.
      if (i % 2 === 0) { const o = south ? 1.8 : .7, a = 3.2, h = 4.4; b.pushQuad(0, e.p(0, TOP, o), e.p(0, TOP + h, -a), e.p(e.len, TOP + h, -a), e.p(e.len, TOP, o), ROOF, e.p(0, 4, 4).map((v, t) => v - e.p(0, 0, 0)[t])); b.pushQuad(0, e.p(0, TOP + h, -a), e.p(0, TOP + 1, -a - 2.4), e.p(e.len, TOP + 1, -a - 2.4), e.p(e.len, TOP + h, -a), ROOF2, e.p(0, 4, -4).map((v, t) => v - e.p(0, 0, 0)[t])); ribbon(b, [e.p(0, TOP + h + .1, -a), e.p(e.len, TOP + h + .1, -a)], .4, WHITE);
        if (south) for (let k = 1; k < n - 1; k += 2) { const s = k * w + .9, t = s + 2.3; e.quad(b, s, t, TOP + .5, TOP + 2.7, 1, (k * 3) % 8 === 1 ? LIT : GL[k % 3], (k * 3) % 8 === 1 ? GLOW : GLASS); for (const x of [s, t]) b.pushTri(0, e.p(x, TOP + .4, 1.45), e.p(x, TOP + 2.8, 1), e.p(x, TOP + 2.8, -1.4), WHITE); b.pushQuad(0, e.p(s - .2, TOP + 2.8, 1.2), e.p(t + .2, TOP + 2.8, 1.2), e.p(t + .2, TOP + 3.3, -2), e.p(s - .2, TOP + 3.3, -2), ROOF2, [0, 1, 0]); }
        const ns = Math.round(e.len / 2.8); for (let k = 1; k < ns; k++) ribbon(d, [e.p(k * e.len / ns, TOP + .04, o), e.p(k * e.len / ns, TOP + h + .04, -a)], .07, ROOF2, { across: [e.dx, 0, e.dz] }); }
      else { const a = [0, 3.2, 5.6, e.len - 5.6, e.len - 3.2, e.len], h = [0, 4.4, 1, 1, 4.4, 0]; for (let k = 0; k < 5; k++) b.pushQuad(0, e.p(a[k], TOP - .1), e.p(a[k], TOP + h[k]), e.p(a[k + 1], TOP + h[k + 1]), e.p(a[k + 1], TOP - .1), CREAM); }
    });
    slab(b, q, TOP + 1, FLAT);
    for (let k = 0; k < 6; k++) { const c = mix(mix(q[0], q[1], (k + .7) / 6.6), mix(q[3], q[2], (k + .7) / 6.6), .5); addBox(b, c[0] - 1.6, c[0] + 1.6, TOP + 1, TOP + 2.6, c[1] - 1, c[1] + 1, k % 2 ? 0xa3a59f : WHITE); }
  };
  wing(EAST, [1, 3], 1); wing(WEST, [1], 4);
  // Towers: at the elbow and at the east end, taller, with a steep pitched roof running north to south.
  for (const [n, q] of TOWER.entries()) { const T = TOP + 1.6; slab(b, q, T, FLAT); walls(q, (e, i) => { e.quad(b, 0, e.len, -9, Y + 4, .06, STONE); e.quad(b, 0, e.len, Y + 4, T, 0, CREAM); const s = e.len / 2, wide = i % 2 ? [.14, .32, .5, .68, .86] : [.3, .7];
      for (let f = 0; f < NF; f++) for (const [k, t] of wide.entries()) { if (n === 0 && i % 2) continue; const y = Y + 4 + f * FL, on = (f * 3 + k * 5 + n + i) % 9 === 0, c = e.len * t; e.quad(b, c - .85, c + .85, y + .7, y + 2.4, .04, on ? LIT : GL[(f + k) % 3], on ? GLOW : GLASS); e.quad(d, c - .95, c + .95, y + .58, y + .7, .06, WHITE); e.quad(d, c - .04, c + .04, y + .7, y + 2.4, .07, WHITE); }
      for (const c of [.45, e.len - .45]) e.quad(b, c - .45, c + .45, Y + 4, T, .1, WHITE); e.bar(b, 0, e.len, T - .7, T, 0, .5, WHITE); if (i % 2 === 0) { e.quad(b, s - 1.1, s + 1.1, T + .6, T + 2.8, .05, LIT, GLOW); e.bar(d, s - 1.2, s + 1.2, T + .45, T + .6, 0, .14, WHITE); } });
    gable(q, T, 6.2, 1, ROOF, CREAM); }
  // Glazed lobby porch on the car park side of the east wing.
  { const e = edge(EAST[1], EAST[0], -1), f = edge(EAST[0], EAST[1], 1), g = Math.hypot(...f.p(1, 0, 5).filter((_, i) => i !== 1).map((v, i) => v - EAST[3][i])) > Math.hypot(...f.p(1, 0, -5).filter((_, i) => i !== 1).map((v, i) => v - EAST[3][i])) ? f : e, c = g.len * .5; g.bar(b, c - 9, c + 9, Y + 3.4, Y + 4.3, 0, 7, WHITE); for (const s of [-8, -2.7, 2.7, 8]) { const p = g.p(c + s, 0, 6.2); addBox(b, p[0] - .35, p[0] + .35, -4, Y + 3.4, p[2] - .35, p[2] + .35, STONE); } g.quad(b, c - 8, c + 8, Y, Y + 3.4, .5, LIT, GLOW); for (let s = -8; s <= 8; s += 2) g.bar(b, c + s - .07, c + s + .07, Y, Y + 3.4, .4, .7, DARK); }

  // ---- Ski house: two flat roofed floors between three gabled halls, sun terrace to the slope.
  const y0 = -1.2, H = 9.6, B = HOUSE.body;
  walls(B, (e, i) => { if (i % 2) return; const n = Math.round(e.len / 3.4), w = e.len / n, south = i === 2; e.quad(b, 0, e.len, -9, y0, .08, STONE); e.quad(b, 0, e.len, y0, H, 0, CREAM);
    for (let k = 0; k < n; k++) for (const [a, c] of [[.2, 3.6], [5, 8.2]]) { const on = (k * 5 + a * 3 | 0) % 6 === 0; e.quad(b, k * w + .25, k * w + w - .25, y0 + a, y0 + c, .04, on ? LIT : GL[(k + (a | 0)) % 3], on ? GLOW : GLASS); e.quad(d, k * w + w / 2 - .05, k * w + w / 2 + .05, y0 + a, y0 + c, .08, WHITE); e.quad(d, k * w + .25, k * w + w - .25, y0 + a + 2.2, y0 + a + 2.3, .08, WHITE); }
    e.bar(b, 0, e.len, y0 + 4, y0 + 4.5, 0, south ? 2.4 : .4, WHITE); e.bar(b, 0, e.len, H - .5, H + .9, -.3, .5, WHITE); });
  slab(b, B, H, FLAT);
  for (let k = 0; k < 8; k++) { const c = mix(mix(B[0], B[1], .1 + k * .035), mix(B[3], B[2], .1 + k * .035), k % 2 ? .3 : .65); addBox(b, c[0] - 1.1, c[0] + 1.1, H, H + 1.5, c[1] - .9, c[1] + .9, k % 3 ? 0xa3a59f : WHITE); }
  for (const [n, q] of HOUSE.halls.entries()) { const T = H + 2.2; walls(q, (e, i) => { const n1 = i % 2 ? 7 : 3, w = e.len / n1; e.quad(b, 0, e.len, -9, y0 + 1, .08, STONE); e.quad(b, 0, e.len, y0 + 1, T, 0, i % 2 ? CREAM : OCHRE);
      for (let k = 0; k < n1; k++) { if (i % 2 && n === 1) continue; if (i % 2 && ((n === 0 && i === 1) || (n === 2 && i === 3)) && k > 0 && k < 5) continue; for (const [a, c] of [[.6, 3.6], [5.2, 8.4]]) { const on = (k + n + (a | 0)) % 4 === 1; e.quad(b, k * w + .8, k * w + w - .8, y0 + a, y0 + c, .05, on ? LIT : GL[k % 3], on ? GLOW : GLASS); e.bar(b, k * w + .65, k * w + w - .65, y0 + a - .15, y0 + a, 0, .2, WHITE); for (const t of [.38, .62]) e.quad(d, k * w + w * t - .05, k * w + w * t + .05, y0 + a, y0 + c, .09, WHITE); } }
      for (const c of [.3, e.len - .3]) e.quad(b, c - .3, c + .3, y0, T, .1, WHITE); e.bar(b, 0, e.len, y0 + 4, y0 + 4.5, 0, .3, WHITE); e.bar(b, 0, e.len, T - .3, T, 0, .25, WHITE);
      if (i % 2 === 0) { const s = e.len / 2; e.quad(b, s - 1.6, s + 1.6, T + .5, T + 2.9, .05, n === 1 ? LIT : GL[1], n === 1 ? GLOW : GLASS); for (const t of [-1.6, -.05, 1.5]) e.bar(b, s + t - .05, s + t + .1, T + .5, T + 2.9, .02, .16, WHITE); } });
    const r = gable(q, T, n === 1 ? 6.6 : 5.6, 1.1, n === 1 ? 0x6d7675 : ROOF, OCHRE);
    if (n === 1) for (let k = 1; k < 9; k++) { const t = k / 9, p = mix(q[3], q[2], t), h = 6.6 * (1 - Math.abs(t - .5) * 2); ribbon(b, [[p[0] + r.u[0] * .9, T + .2, p[1] + r.u[1] * .9], [p[0] + r.u[0] * .9, T + h, p[1] + r.u[1] * .9]], .22, WHITE, { across: [r.s[0], 0, r.s[1]] }); } }
  // Terrace with rail, tables, ski racks and lamps, then steps to the snow.
  const D = HOUSE.deck; slab(b, D, y0, 0x9c9588); walls(D, (e, i) => { e.quad(b, 0, e.len, -9, y0, 0, STONE); if (i !== 2 && i !== 1 && i !== 3) return; for (const h of [.5, 1.05]) ribbon(h > 1 ? b : d, [e.p(0, y0 + h, -.2), e.p(e.len, y0 + h, -.2)], h > 1 ? .1 : .05, STEEL); for (let s = 0; s < e.len; s += 2.4) ribbon(d, [e.p(s, y0, -.2), e.p(s, y0 + 1.05, -.2)], .07, STEEL, { across: [e.dx, 0, e.dz] }); });
  const T = (u, v) => mix(mix(D[0], D[1], u), mix(D[3], D[2], u), v);
  for (let k = 0; k < 12; k++) { const u = .05 + k * .08, [x, z] = T(u, .62); if (Math.abs(u - .47) < .05) continue; addBox(b, x - .8, x + .8, y0 + .68, y0 + .76, z - .8, z + .8, 0x8b6a49, 0, { bottom: true }); addBox(d, x - .08, x + .08, y0, y0 + .7, z - .08, z + .08, DARK); for (const s of [-1.25, 1.25]) addBox(d, x + s - .25, x + s + .25, y0 + .4, y0 + .48, z - .5, z + .5, 0x8b6a49, 0, { bottom: true }); if (k % 2) { tube(b, [[x, y0, z], [x, y0 + 2.7, z]], .05, WHITE, { sides: 4 }); const c = [x, y0 + 3, z], R = i => [x + Math.cos(i * Math.PI / 4) * 1.6, y0 + 2.35, z + Math.sin(i * Math.PI / 4) * 1.6]; for (let i = 0; i < 8; i++) b.pushTri(0, R(i), R(i + 1), c, k % 4 === 1 ? 0xb06a52 : WHITE); } }
  const skis = [0xb5473a, 0x3e6f8e, 0xd8d6cc, 0xd3a637, 0x4e7d5a]; for (const u of [.2, .36, .62, .8]) { const [x, z] = T(u, .93); addStrut(b, [x - 2, y0, z], [x - 2, y0 + 1.1, z], .05, 0x855d40); addStrut(b, [x + 2, y0, z], [x + 2, y0 + 1.1, z], .05, 0x855d40); for (let i = 0; i < 11; i++) { const q = x - 1.8 + i * .34; d.pushQuad(0, [q, y0, z + .2], [q + .1, y0, z + .2], [q + .1, y0 + 1.7, z - .05], [q, y0 + 1.7, z - .05], skis[i * 3 % 5], [0, .1, 1]); } }
  for (const u of [.02, .27, .5, .73, .98]) { const [x, z] = T(u, .97); tube(b, [[x, y0, z], [x, y0 + 4.2, z]], .07, DARK, { sides: 5 }); addBox(b, x - .2, x + .2, y0 + 4.2, y0 + 4.6, z - .2, z + .2, 0xffe2b0, GLOW, { bottom: true }); }

  const f1 = q => q.map(p => p.map(v => +v.toFixed(1)));
  return { L, coll: [{ pts: f1(EAST), h: TOP }, { pts: f1(WEST), h: TOP }, ...TOWER.map(q => ({ pts: f1(q), h: TOP })), { pts: f1(B), h: H }, ...HOUSE.halls.map(q => ({ pts: f1(q), h: H + 2 }))], plat: [] };
}
