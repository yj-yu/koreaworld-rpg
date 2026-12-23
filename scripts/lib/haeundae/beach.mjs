// Haeundae beach front: visitor building, round square with the place name, watch towers.
import { createLeveled, surface, tube, lathe, slab, walls, addBox, railing, GLASS, GLOW } from '../leveled-kit.mjs';
import { frame, prism, shopfront } from './frame.mjs';

const WHITE = 0xd2d0c8, STONE = 0xb3aca0, STONE2 = 0x9e978c, BLUE = 0x3f7894, WOOD = 0x92745a, STEEL = 0xb6bbbd;
const { cos, sin, PI } = Math;
// u runs along the shore, w towards the sea (the coast is turned about 14 degrees here).
const F = frame([0, 0], [.97, -.243], [.243, .97]);

// Map outlines (ODbL), local metres.
const HALL = [[-22, -5.9], [-23.4, -9.5], [-22.1, -16], [-17.5, -21], [-17.3, -26.3], [-7.3, -27], [-6.6, -24.1], [-4, -24.6], [-2.1, -13.8], [-9.6, -12.5], [-13.7, -6.6]];
const TOWER = [[-5.1, -29.6], [-1.6, -30], [1.2, -18.3], [-2.1, -13.8], [-4, -24.6]];

const grow = (ring, k) => { const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]); return ring.map(([x, z]) => { const l = Math.hypot(x - c[0], z - c[1]); return [x + (x - c[0]) / l * k, z + (z - c[1]) / l * k]; }); };

// Hangul strokes on a 10 x 10 grid: [x0, y0, x1, y1] bars, or [cx, cy, r] rings.
const HAE = [[1.6, 9.1, 3.2, 9.9], [.2, 7.5, 4.6, 8.3], [2.4, 4.9, 1.9], [5.5, .2, 6.5, 9.9], [6.4, 4.8, 7.9, 5.6], [7.8, .2, 8.8, 9.9]];
const UN = [[4.6, 7.9, 2], [.2, 4.5, 9, 5.4], [4.2, 2.6, 5.1, 4.6], [1.5, .1, 2.4, 2.9], [1.5, .1, 8, 1]];
const DAE = [[.3, 7.8, 4.5, 8.7], [.3, 2, 1.3, 8], [.3, 1.9, 4.7, 2.8], [5.5, .2, 6.5, 9.9], [6.4, 4.8, 7.9, 5.6], [7.8, .2, 8.8, 9.9]];

export function beach() {
  const L = createLeveled({ emissive: [1, .82, .55], matte: { rough: .7, metal: .03 }, seed: 21, flat: true }), { b, d } = L;
  // Visitor building: two glazed floors with deep slab edges, lookout room above.
  prism(b, HALL, -3, 7.6, WHITE, { top: 0x9fa09a });
  prism(b, TOWER, -3, 10.9, BLUE, { top: 0x8f9492 });
  walls(HALL, (e, i) => {
    if (i === 7 || i === 8) return;
    const s0 = .35, s1 = e.len - .35;
    shopfront(L, e, { s0, s1, y0: .15, y1: 3.1, bay: 1.7, o: .06, lit: k => (k + i) % 4 === 1, frame: 0xb9c0c2 });
    shopfront(L, e, { s0, s1, y0: 4.5, y1: 6.9, bay: 1.7, o: .06, lit: k => (k * 3 + i) % 7 === 2, frame: 0xb9c0c2 });
  });
  for (const [y0, y1, k, hex] of [[3.5, 3.85, 1.3, WHITE], [7.45, 7.95, 1, WHITE]]) prism(b, grow(HALL, k), y0, y1, hex, { bottom: 0xa7a9a5 });
  { const r = grow(HALL, 1.1).map(([x, z]) => [x, 3.86, z]); railing(b, r.slice(0, 7), { gap: 1.8, bars: 3, h: 1 }); railing(b, [r[9], r[10], r[0]], { gap: 1.8, bars: 3, h: 1 }); }
  walls(TOWER, (e, i) => { if (i < 3) { shopfront(L, e, { s0: .3, s1: e.len - .3, y0: 8.2, y1: 10.3, bay: 1.5, o: .06, lit: k => (k + i) % 3 === 0 }); if (e.len > 5) for (let y = 1; y < 7.6; y += 1.1) e.bar(d, 0, e.len, y, y + .06, 0, .05, 0x33647c); } });
  prism(b, grow(TOWER, 1.1), 10.9, 11.3, WHITE, { bottom: 0xa7a9a5 });
  walls(TOWER, (e, i) => { if (i === 1) { e.bar(b, 2.2, 4.4, 0, 2.5, 0, .1, 0x59686f); e.bar(b, 1.6, 5, 2.8, 3, 0, 1.6, WHITE); e.quad(b, 6, 9.6, 5, 6.5, .1, 0xd6d7d3); } });
  tube(b, [[-2.6, 11.3, -22], [-2.6, 15.5, -22]], .07, STEEL, { sides: 5 });
  tube(b, [[-3.4, 14.6, -22], [-1.8, 14.6, -22]], .04, STEEL, { sides: 4 });
  for (const [x, z] of [[-14, -20], [-11, -17], [-17, -12]]) { addBox(b, x - .7, x + .7, 7.95, 8.95, z - .5, z + .5, 0x9da3a4); addBox(d, x - .55, x + .55, 8.95, 9.02, z - .36, z + .36, 0x565d60); }
  // The ground falls about 3 m from the building to the sand, so each group sits at its own level.
  const drop = (y, make) => { const from = [b, d].map(k => k.buckets.map(q => q.pos.length)); make(); [b, d].forEach((k, i) => k.buckets.forEach((q, j) => { for (let n = from[i][j] + 1; n < q.pos.length; n += 3) q.pos[n] += y; })); };
  drop(-1.3, () => {
  // Round square with granite rings and three steps towards the sand.
  const [px, , pz] = F.at(24, 0, 2);
  lathe(b, px, pz, [[15.6, -4], [15.6, -.18], [14.9, -.18], [14.9, -.03], [14.2, -.03], [14.2, .12]], STONE2, { sides: 48, hard: false });
  [[0, 3, 0xa58a72], [3, 7.5, STONE], [7.5, 8.2, 0x7f7a72], [8.2, 12.6, STONE], [12.6, 14.2, 0xc0b9ac]].forEach(([r0, r1, c]) => lathe(b, px, pz, [[r1, .12], [r0, .12]], c, { sides: 48 }));
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; tube(d, [[px + 3 * cos(a), .125, pz + 3 * sin(a)], [px + 12.6 * cos(a), .125, pz + 12.6 * sin(a)]], .025, 0x857f75, { sides: 3 }); }
  // Curved stone benches with a warm strip under the seat.
  for (const [a0, a1] of [[.35, 1.05], [2.1, 2.8], [3.5, 4.1], [5.3, 5.9]]) for (const [r0, r1, y0, y1, c, m] of [[10.4, 11, .56, .68, WOOD, 0], [10.5, 10.9, .12, .5, 0xc0b9ac, 0], [10.47, 10.93, .5, .56, 0xf0dcb0, GLOW]]) {
    lathe(b, px, pz, [[r0, y0], [r0, y1], [r1, y1], [r1, y0]], c, { sides: 10, from: a0, to: a1, bucket: m });
    for (const a of [a0, a1]) b.pushQuad(m, [px + r0 * cos(a), y0, pz + r0 * sin(a)], [px + r1 * cos(a), y0, pz + r1 * sin(a)], [px + r1 * cos(a), y1, pz + r1 * sin(a)], [px + r0 * cos(a), y1, pz + r0 * sin(a)], c);
  }
  // Place name in Korean, read from the town side with the sea behind it.
  const S = .24, letter = (glyph, u0) => { for (const g of glyph) {
    const U = x => u0 - x * S, w0 = 12.6, w1 = 13.25;
    if (g.length === 4) F.box(b, U(g[2]), U(g[0]), .62 + g[1] * S, .62 + g[3] * S, w0, w1, 0x4c8fb0, 0, { bottom: 0x3a7391 });
    else { const n = 18, p = (r, a, w) => F.at(U(g[0] + r * cos(a)), .62 + (g[1] + r * sin(a)) * S, w);
      for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = (i + 1) / n * 2 * PI, R = g[2], r = g[2] - .95;
        b.pushQuad(0, p(r, a, w0), p(R, a, w0), p(R, c, w0), p(r, c, w0), 0x4c8fb0); b.pushQuad(0, p(r, a, w1), p(r, c, w1), p(R, c, w1), p(R, a, w1), 0x4c8fb0);
        b.pushQuad(0, p(R, a, w0), p(R, a, w1), p(R, c, w1), p(R, c, w0), 0x3a7391); b.pushQuad(0, p(r, a, w0), p(r, c, w0), p(r, c, w1), p(r, a, w1), 0x3a7391); } }
  } };
  F.box(b, 20.1, 27.9, -2, .62, 12.3, 13.55, 0xc0b9ac);
  F.box(b, 20.3, 27.7, .5, .58, 12.24, 12.3, 0xf0dcb0, GLOW);
  letter(HAE, 27.5); letter(UN, 25.1); letter(DAE, 22.7);

  });

  // Watch towers on the sand.
  for (const [u, w, y] of [[-34, 24, -2.8], [52, 20, -3.6]]) drop(y, () => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) F.line(b, [[u + x * 1.45, -3, w + z * 1.45], [u + x * 1.05, 3.1, w + z * 1.05]], .1, WOOD, { sides: 5 });
    for (const [p, q] of [[[-1, -1], [1, 1]], [[1, -1], [-1, 1]]]) for (const k of [-1, 1]) { F.line(b, [[u + p[0] * 1.3, .3, w + k * 1.3], [u + q[0] * 1.1, 2.7, w + k * 1.1]], .05, WOOD); F.line(b, [[u + k * 1.3, .3, w + p[0] * 1.3], [u + k * 1.1, 2.7, w + q[0] * 1.1]], .05, WOOD); }
    F.box(b, u - 1.5, u + 1.5, 3.1, 3.25, w - 1.5, w + 1.5, WOOD, 0, { bottom: 0x7b6350 });
    const c = [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4], [-1.4, -.4]].map(([x, z]) => F.at(u + x, 3.25, w + z)); railing(b, c, { gap: 1.4, bars: 3, h: 1, hex: WHITE, r: .03 });
    for (const x of [-1.3, 1.3]) for (const z of [-1.3, 1.3]) F.line(b, [[u + x, 3.25, w + z], [u + x, 5.5, w + z]], .05, WHITE);
    for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) b.pushTri(0, F.at(u + p[0] * 1.8, 5.45, w + p[1] * 1.8), F.at(u, 6.5, w), F.at(u + q[0] * 1.8, 5.45, w + q[1] * 1.8), 0xc0563f);
    F.box(b, u - .3, u + .3, 3.25, 3.75, w - .2, w + .3, BLUE);
    for (const s of [-.3, .3]) F.line(b, [[u + s, -1.5, w - 3.4], [u + s, 3.25, w - 1.5]], .04, STEEL);
    for (let k = 0; k < 9; k++) { const t = .28 + k * .08; F.line(d, [[u - .3, -1.5 + 4.75 * t, w - 3.4 + 1.9 * t], [u + .3, -1.5 + 4.75 * t, w - 3.4 + 1.9 * t]], .03, STEEL, { sides: 3 }); }
  });
  // Promenade lamps shaped like tall masts.
  for (const [u, y] of [[-26, -2.2], [2, -1.3], [46, -3.2], [64, -3.4]]) drop(y, () => {
    F.line(b, [[u, -2, 9], [u, 7.4, 9]], k => .11 - .05 * k, STEEL, { sides: 6 });
    F.line(b, [[u, 6.6, 9], [u + .1, 7.5, 9.6], [u, 7.8, 10.6]], .05, STEEL);
    F.box(b, u - .16, u + .16, 7.66, 7.78, 10, 11, 0x8d9396); F.box(b, u - .12, u + .12, 7.62, 7.66, 10.1, 10.9, 0xf4e4c0, GLOW);
  });
  const f1 = r => r.map(p => p.map(v => +v.toFixed(1)));
  return { L, coll: [{ pts: HALL, h: 7.6 }, { pts: TOWER, h: 11.3 }, { pts: f1(F.flat([[20.1, 12.3], [27.9, 12.3], [27.9, 13.55], [20.1, 13.55]])), h: 2 }] };
}
