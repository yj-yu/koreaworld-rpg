// Miryang Arirang space observatory and the weather museum beside it, opened 2020. Published: four
// storeys, 6,243 m2 of floor (twig24.com 2020-05-21), planetarium on floor 2, observation rooms on
// floor 4 with a 0.7 m reflector (ko.wikipedia.org). Plan and place: OpenStreetMap (ODbL) and aerial
// views, which were only looked at: great silver ball at the north end, long vaulted hall, two smaller
// domes to the east, covered ramp to the west, round terraced court and the curved museum wing.
// South front after a tourism photograph (korean.visitkorea.or.kr, viewed only): an eye shaped roof tube
// over a dark zinc block, thin porch, brick red glass entrance, outside steel stair, ribbed drum with a dome
// on white posts, the museum's pale ribbed wall that slopes down to the north, grey ball and white rocket.
// Estimated: all heights and exact sizes, the west and north sides, lights.
import { addBox, lathe, slab, tube, ribbon, walls, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { kit, terrain } from './parts.mjs';

// Ground every 15 m from x -60, z -60; y 0 is the entrance level at the hill crest.
const G = [[75.8,79,80.6,80.9,78.9,75.7,72.4,70,69.2],[78.5,82.4,84.6,84.7,83,79.3,75.6,73,71.1],[81.3,86.2,88.3,88.4,86.6,83.1,79.5,76.4,74.1],[83.6,88.2,91.1,91.3,89.5,85.8,82.2,79.3,76.5],[85,90.1,93.3,94.2,91.8,87.6,84,81.1,77.8],[85.7,90.9,94,94.8,93,89.1,84.7,81.5,77.8],[84.7,89.8,93,93.8,91.9,88.5,84.4,80.8,77.4],[83.8,87.7,91,91.8,89.8,86.8,83.5,79.5,75.5],[82.5,85.3,88.2,88.8,87.4,84.6,80.9,78,74.6]];
export const DEM = 94.2, ground = terrain(G, -60, -60, 15, DEM);
const WHITE = 0xd2d3cf, GREY = 0x9ba1a4, DARK = 0x4c5358, GL = 0x40566a, SILVER = 0xb4bbc0, SEAM = 0x868f95, STONE = 0x85817a, LIT = 0xb5af98, ZINC = 0x565b60, ZINC2 = 0x62686d, BRICK = 0x7d4c3f, AQUA = 0xa9b8b5, PAVE = 0xa7a194, PAVE2 = 0x84807a, ROOF = 0xaeb9ba;
const T = Math.PI * 2;
// Hall frame: s east, t south along the vault.
const A = 11.5 * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), O = [-1.5, 7];
const at = (s, t) => [O[0] + s * ca + t * sa, O[1] - s * sa + t * ca];
const R = (s0, s1, t0, t1) => [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)];
const q1 = p => p.map(v => +v.toFixed(1));

export const VAULT = R(-7.4, 7.4, -17.5, 18.5), EAST = R(7.4, 17.5, -16, 10), LINK = [[-12.6, -18.6], [6, -21.2], [8, -10], [-10.8, -8]], PORCH = R(-6, 6, 18.5, 37), BALL = [-3, -29.5, 11.2];
export const COURT = [-21, 40, 19.5];
export const DOMES = [[14, -13.5, 4.1], [19.6, 3.6, 4.7]];
const CR = 54, CI = 39.5, CC = [-6, 32]; // weather museum: two arcs
export const arc = (r, a) => [CC[0] + Math.cos(a) * r, CC[1] + Math.sin(a) * r];
const A0 = 2.02, A1 = 4.02;

/** Raised Korean name of the public observatory in flat strokes on a 4 by 4 grid per syllable. */
const NAME = [ // each stroke [x0, y0, x1, y1] in 0..1
  [[.05, .95, .5, .95], [.05, .55, .5, .55], [.05, .55, .05, .95], [.5, .55, .5, .95], [.75, .45, .75, 1], [.15, .4, .8, .4], [.8, .4, .8, .24], [.8, .24, .15, .24], [.15, .24, .15, .06], [.15, .06, .85, .06]],
  [[0.18, 0.55, 0.42, 0.55], [0.42, 0.55, 0.52, 0.64], [0.52, 0.64, 0.52, 0.86], [0.52, 0.86, 0.42, 0.95], [0.42, 0.95, 0.18, 0.95], [0.18, 0.95, 0.08, 0.86], [0.08, 0.86, 0.08, 0.64], [0.08, 0.64, 0.18, 0.55], [.72, .5, .72, 1], [.72, .85, .95, .85], [.72, .68, .95, .68], [0.36, 0.03, 0.64, 0.03], [0.64, 0.03, 0.75, 0.11], [0.75, 0.11, 0.75, 0.3], [0.75, 0.3, 0.64, 0.38], [0.64, 0.38, 0.36, 0.38], [0.36, 0.38, 0.25, 0.3], [0.25, 0.3, 0.25, 0.11], [0.25, 0.11, 0.36, 0.03]],
  [[0.17, 0.28, 0.43, 0.28], [0.43, 0.28, 0.54, 0.4], [0.54, 0.4, 0.54, 0.7], [0.54, 0.7, 0.43, 0.82], [0.43, 0.82, 0.17, 0.82], [0.17, 0.82, 0.06, 0.7], [0.06, 0.7, 0.06, 0.4], [0.06, 0.4, 0.17, 0.28], [.74, 0, .74, 1], [.74, .55, .96, .55]],
  [[.08, .88, .52, .88], [.52, .88, .52, .55], [.52, .55, .08, .55], [.08, .55, .08, .15], [.08, .15, .55, .15], [.78, 0, .78, 1]],
  [[.08, .95, .5, .95], [.5, .95, .5, .75], [.5, .75, .08, .75], [.08, .75, .08, .52], [.08, .52, .52, .52], [.72, .45, .72, 1], [.72, .72, .92, .72], [0.36, 0.02, 0.64, 0.02], [0.64, 0.02, 0.75, 0.1], [0.75, 0.1, 0.75, 0.29], [0.75, 0.29, 0.64, 0.37], [0.64, 0.37, 0.36, 0.37], [0.36, 0.37, 0.25, 0.29], [0.25, 0.29, 0.25, 0.1], [0.25, 0.1, 0.36, 0.02]],
  [[0.35, 0.55, 0.65, 0.55], [0.65, 0.55, 0.76, 0.64], [0.76, 0.64, 0.76, 0.87], [0.76, 0.87, 0.65, 0.96], [0.65, 0.96, 0.35, 0.96], [0.35, 0.96, 0.24, 0.87], [0.24, 0.87, 0.24, 0.64], [0.24, 0.64, 0.35, 0.55], [.04, .38, .96, .38], [.5, .38, .5, 0]],
  [[.15, .92, .85, .92], [.5, .9, .15, .55], [.5, .9, .85, .55], [.04, .38, .96, .38], [.5, .38, .5, 0]],
  [[.1, .98, .45, .98], [.04, .82, .5, .82], [.27, .82, .06, .5], [.27, .82, .5, .5], [.76, .4, .76, 1], [.55, .7, .76, .7], [.15, .32, .15, .05], [.15, .05, .85, .05]],
  [[.22, .96, .78, .96], [.22, .68, .78, .68], [.22, .68, .22, .96], [.78, .68, .78, .96], [.04, .52, .96, .52], [.5, .52, .5, .36], [.18, .32, .18, .06], [.18, .06, .85, .06]],
  [[.08, .85, .5, .85], [.08, .15, .5, .15], [.08, .15, .08, .85], [.68, 0, .68, 1], [.9, 0, .9, 1], [.68, .5, .9, .5]],
];
function sign(b, e, s0, y, h) { NAME.forEach((g, i) => g.forEach(([a, c, u, v]) => { const x = s0 + i * h * 1.06, w = .055 * h, k = h * .9; const l = Math.hypot(u - a, v - c), nx = -(v - c) / l * w, ny = (u - a) / l * w; b.pushQuad(0, e.p(x + a * k + nx, y + c * k + ny, .07), e.p(x + u * k + nx, y + v * k + ny, .07), e.p(x + u * k - nx, y + v * k - ny, .07), e.p(x + a * k - nx, y + c * k - ny, .07), 0xe0e0da, [e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0], 0, e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]]); })); }

export function build() {
  const L = kit({ matte: { rough: .42, metal: .22 }, emissive: [1, .88, .66], seed: 7 }), { b, d } = L;
  let n = 0;
  const foot = (ring, top, skip = () => 0) => walls(ring, (e, i) => { if (skip(i)) return; const lo = Math.min(...[0, .5, 1].map(t => { const p = e.p(e.len * t, 0); return ground(p[0], p[2]); })); if (lo - 2 >= top) return; e.quad(b, 0, e.len, lo - 2.5, top, .04, STONE); const m = Math.round(e.len / 3.2); for (let k = 1; k < m; k++) e.quad(d, e.len * k / m, e.len * k / m + .04, Math.max(lo - .5, top - 6), top, .055, 0x66635c); for (let y = top - 1.6; y > lo; y -= 1.6) e.quad(d, 0, e.len, y, y + .04, .055, 0x66635c); });
  // One storey: metal band, recessed glass, slim fins.
  const storey = (e, y, h, { sill = 1.1, head = .7, bay = 3.4, wall = WHITE } = {}) => {
    const c = Math.max(1, Math.round(e.len / bay)), w = e.len / c; e.quad(b, 0, e.len, y, y + sill, 0, wall); e.quad(b, 0, e.len, y + h - head, y + h, 0, wall);
    b.pushQuad(0, e.p(0, y + sill, 0), e.p(0, y + sill, -.3), e.p(e.len, y + sill, -.3), e.p(e.len, y + sill, 0), GREY, [0, 1, 0]);
    for (let k = 0; k < c; k++) { const lit = (n++ * 7) % 11 < 2, a = k * w; e.quad(b, a, a + w, y + sill, y + h - head, -.3, lit ? LIT : k % 3 ? GL : 0x4a6072, lit ? GLOW : GLASS); { const o = Math.max(0, a - .07); if (k % 2) e.quad(d, o, a + .07, y + sill, y + h - head, .06, GREY); else e.bar(b, o, a + .07, y + sill, y + h - head, -.3, .1, GREY); } e.quad(d, a + w / 2 - .03, a + w / 2 + .03, y + sill, y + h - head, -.24, DARK); }
    e.quad(d, 0, e.len, y + sill + .8, y + sill + .86, -.24, DARK);
  };
  const parapet = (ring, y, h = .8, top = ROOF) => { slab(b, ring, y + .05, top); walls(ring, e => { e.bar(b, 0, e.len, y - .1, y + h, -.25, .1, WHITE); e.quad(b, 0, e.len, y, y + h, -.25, 0xb4b6b3); }); };

  // Hall: zinc block with strip windows below, eye shaped roof tube on top, open to the south.
  const HB = 9.4, HW = 6.6, YE = 12.6, EW = 8.3, up = 3.1, dn = 3.2, N0 = -18.2, N1 = 19.4, NS = 14;
  const eye = (k, sgn, t, q = 1) => { const u = k * 2 - 1, c = Math.cos(u * Math.PI / 2), p = at(u * EW * q, t); return [p[0], YE + sgn * (sgn > 0 ? up : dn) * Math.pow(c, .82) * q, p[1]]; };
  const BODY = R(-HW, HW, -17.5, 16.6);
  foot(BODY, 0); foot(VAULT, -.4, i => i !== 1 && i !== 3);
  walls(BODY, (e, i) => { if (i === 0) { e.quad(b, 0, e.len, 0, 11, 0, ZINC); return; } if (i === 2) return; storey(e, 0, 4.4, { wall: ZINC }); storey(e, 4.4, 5, { sill: 1.1, head: 1.6, wall: ZINC2 }); });
  { // South front of the block: glass doors between brick piers, seamed zinc above the porch, round badge.
    const e = edge(at(-HW, 16.6), at(HW, 16.6), -1), w = e.len; e.quad(b, 0, w, 0, 4.2, 0, BRICK); e.quad(b, 0, w, 4.2, 11.2, 0, ZINC);
    e.quad(b, 3.2, 10, .1, 3.6, .04, 0x37464d, GLASS); for (const x of [3.2, 5.4, 6.55, 7.7, 10]) e.bar(b, x - .06, x + .06, .1, 3.6, .04, .12, 0xb9bdbd); e.bar(b, 3.2, 10, 2.5, 2.62, .04, .12, 0xb9bdbd); e.quad(b, 5.5, 7.6, .15, 2.45, .06, LIT, GLOW);
    for (let x = .6; x < w; x += .82) e.quad(x % 1.64 < .82 ? b : d, x, x + .05, 4.7, 9.4, .03, 0x474c51); for (const y of [6.1, 7.6]) e.quad(d, 0, w, y, y + .05, .03, 0x474c51);
    const c = e.p(2.2, 7.7, .1); for (let k = 0; k < 14; k++) { const q = j => { const a = j / 14 * T, p = e.p(2.2 + Math.cos(a) * .95, 7.7 + Math.sin(a) * .95, .1); return p; }; b.pushTri(0, c, q(k), q(k + 1), k < 9 && k > 1 ? 0xc79a4a : 0xe0d9c6, [sa, 0, ca]); }
    for (const [y, h, n, x0] of [[8.15, .62, 11, 3.6], [7, .3, 24, 3.6]]) for (let i = 0; i < n; i++) { const u = x0 + i * 8.6 / n, m = 8.6 / n * .72; if (n > 20) { if (i !== 7 && i !== 15) e.bar(d, u, u + m, y, y + h * (i % 3 ? .75 : 1), 0, .08, 0xd9dad6); } }
    sign(d, e, 3.6, 7.75, .86); }
  for (let k = 0; k < NS; k++) { const a = k / NS, c = (k + 1) / NS, m = ((a + c) - 1) * Math.PI / 2; for (const g of [1, -1]) {
      const nr = [Math.sin(m) * ca, g * Math.cos(m) + .05 * g, -Math.sin(m) * sa]; b.pushQuad(0, eye(a, g, N0), eye(c, g, N0), eye(c, g, N1 + (g > 0 ? .9 : .5)), eye(a, g, N1 + (g > 0 ? .9 : .5)), g > 0 ? (k % 2 ? 0x8f979c : 0x868e93) : 0x71787d, nr);
      // Splayed metal reveal in to the frosted glass of the pupil.
      const o = N1 + (g > 0 ? .9 : .5); b.pushQuad(0, eye(a, g, o), eye(c, g, o), eye(c, g, N1 - 1, .78), eye(a, g, N1 - 1, .78), k % 2 ? 0x7b8388 : 0x6f777c, [-Math.sin(m) * ca + sa, -g * Math.cos(m), ca]); }
    b.pushQuad(GLASS, eye(a, -1, N1 - 1, .78), eye(a, 1, N1 - 1, .78), eye(c, 1, N1 - 1, .78), eye(c, -1, N1 - 1, .78), k > 3 && k < 10 ? 0x9dadb3 : 0x8c9da4, [sa, 0, ca]); b.pushQuad(0, eye(a, -1, N0), eye(a, 1, N0), eye(c, 1, N0), eye(c, -1, N0), ZINC2, [-sa, 0, -ca]);
    if (k) { const p = eye(a, -1, N1 - .96, .77), q = eye(a, 1, N1 - .96, .77); ribbon(k % 2 ? d : b, [p, q], .07, 0xc3c9ca, { across: [ca, 0, -sa] }); } }
  for (let j = 0; j <= 12; j++) { const t = N0 + (N1 - N0 + .7) * j / 12; ribbon(j % 4 ? d : b, Array.from({ length: 13 }, (_, k) => { const p = eye(k / 12, 1, t); return [p[0], p[1] + .05, p[2]]; }), .12, SEAM, { across: [sa, 0, ca] }); }
  for (const s of [-1, 1]) { const e = s > 0 ? edge(at(7.4, 12), at(7.4, N0), -1) : edge(at(-7.4, N0), at(-7.4, 12), -1); e.quad(b, 0, e.len, 9.4, 10.6, -.8, ZINC2); }
  // Brick stair core east of the entrance with a zinc box above and an outside steel stair in flights.
  { const r = R(HW, 12.6, 10, 15.6); foot(r, 0); walls(r, (e, i) => { e.quad(b, 0, e.len, 0, 8, 0, BRICK); e.quad(b, 0, e.len, 8, 11.4, 0, ZINC); for (let y = 1; y < 8; y += 1) e.quad(d, 0, e.len, y, y + .035, .015, 0x73392c); if (i !== 1 && i !== 2) return; for (const y of [1, 5]) { e.quad(b, 1.2, 3.4, y, y + 2.1, .03, GL, GLASS); e.bar(d, 1.1, 3.5, y - .08, y, 0, .1, 0x5b6463); } }); slab(b, r, 11.4, 0x6e7478);
    const P = (s, y, t) => { const p = at(s, t); return [p[0], y, p[1]]; }, ST = 0x55635f, a0 = 8.2, a1 = 15.2, dir = [sa, 0, ca]; let y = 0;
    for (let f = 0; f < 3; f++) { const [s0, s1] = f % 2 ? [a1, a0] : [a0, a1], y1 = y + 3.1, t = 17.2 + (f % 2) * 1.5;
      for (const o of [-.65, .65]) { ribbon(b, [P(s0, y + .02, t + o), P(s1, y1 + .02, t + o)], .3, ST); ribbon(b, [P(s0, y + 1.1, t + o), P(s1, y1 + 1.1, t + o)], .07, ST); for (const h of [.45, .78]) ribbon(d, [P(s0, y + h, t + o), P(s1, y1 + h, t + o)], .04, ST); }
      for (let i = 0; i < 9; i++) { const s = s0 + (s1 - s0) * (i + .5) / 9, v = y + 3.1 * (i + .5) / 9, w = .4; (f % 2 ? d : b).pushQuad(0, P(s - w, v, t - .63), P(s - w, v, t + .63), P(s + w, v, t + .63), P(s + w, v, t - .63), 0x6d7a75, [0, 1, 0]); }
      const L0 = R(Math.min(s1, s1 + (f % 2 ? -1.5 : 1.5)), Math.max(s1, s1 + (f % 2 ? -1.5 : 1.5)), 16.4, 19.5); slab(b, L0, y1, 0x6d7a75); walls(L0, e => { e.quad(b, 0, e.len, y1 - .28, y1, 0, ST); e.quad(b, 0, e.len, y1 + 1.05, y1 + 1.12, 0, ST); for (const h of [.4, .75]) e.quad(d, 0, e.len, y1 + h, y1 + h + .04, 0, ST); }); y = y1; }
    for (const [s, t, h] of [[7, 19.3, 7.2], [a1 + 1.3, 19.3, 10.4], [a1 + 1.3, 16.5, 10.4], [7, 16.8, 7.2]]) { const p = at(s, t); addBox(b, p[0] - .12, p[0] + .12, ground(...p) - 2, h, p[1] - .12, p[1] + .12, ST); } }

  // East rooms, three storeys, with the two observation domes.
  foot(EAST, -4.4); walls(EAST, (e, i) => { if (i === 3) return; storey(e, -4.4, 4.4); storey(e, 0, 4.4); storey(e, 4.4, 4.4); }); parapet(EAST, 8.8, .9, 0xb9c3c4);
  for (const t of [-9.5, -3.5]) { const r = R(9, 15.5, t, t + 3.6); walls(r, e => e.quad(b, 0, e.len, 8.8, 10.6, 0, 0xc4c7c5)); slab(b, r, 10.6, 0xc4c7c5); }
  DOMES.forEach(([x, z, r], i) => { const h = i ? 11.2 : 8, lo = i ? 4.4 : ground(x, z) - 2.5;
    if (i) { lathe(b, x, z, [[0, lo], [r, lo], [r, h], [r + .12, h], [r + .12, h + .4], [r - .5, h + .4]], 0x9ba2a6, { sides: 20 }); for (let q = 0; q < 9; q++) lathe(q % 2 ? d : b, x, z, [[r + .03, lo + .3 + q * .74], [r + .03, lo + .62 + q * .74]], 0x838b90, { sides: 20 });
      for (let q = 0; q < 6; q++) { const a = q / 6 * T + .3, px = x + Math.cos(a) * (r - 1), pz = z + Math.sin(a) * (r - 1); tube(b, [[px, ground(px, pz) - 2, pz], [px, lo, pz]], .28, WHITE, { sides: 6 }); } }
    else lathe(b, x, z, [[r - .3, lo], [r - .3, h], [r + .15, h], [r + .15, h + .4], [r, h + .4]], WHITE, { sides: 20 });
    lathe(b, x, z, Array.from({ length: 6 }, (_, k) => { const a = k / 5 * Math.PI / 2; return [r * Math.cos(a), h + .4 + r * Math.sin(a)]; }), SILVER, { sides: 20 });
    if (!i) for (let k = 0; k < 8; k++) { const a = k / 8 * T; addBox(k % 2 ? d : b, x + Math.cos(a) * (r - .26) - .5, x + Math.cos(a) * (r - .26) + .5, h - 3, h - 1.4, z + Math.sin(a) * (r - .26) - .5, z + Math.sin(a) * (r - .26) + .5, GL, GLASS, { top: true }); }
    const S = i ? -.5 : .7, P = (f, w, o) => { const q = (r + o) * Math.cos(f); return [x + Math.cos(S) * q - Math.sin(S) * w, h + .4 + (r + o) * Math.sin(f), z + Math.sin(S) * q + Math.cos(S) * w]; };
    for (let k = 0; k < 7; k++) { const p = .05 + k * .23, q = p + .23; b.pushQuad(0, P(p, -.7, .05), P(p, .7, .05), P(q, .7, .05), P(q, -.7, .05), 0x8b949a, [Math.cos(S) * Math.cos(p), Math.sin(p), Math.sin(S) * Math.cos(p)]); for (const w of [-.78, .78]) b.pushQuad(0, P(p, w, .02), P(q, w, .02), P(q, w, .25), P(p, w, .25), 0x6d757a); } });

  // Link block and the great ball of the planetarium.
  foot(LINK, -4.4); walls(LINK, (e, i) => { if (i === 2) return; storey(e, -4.4, 4.4); storey(e, 0, 4.4); }); parapet(LINK, 4.4, .9, 0xc3c9c8);
  addBox(b, -8, 2, 4.4, 6.1, -14.4, -11.6, 0xc4c7c5);
  { const [x, z, r] = BALL, cy = 6.2, lo = -9, N = 8; lathe(b, x, z, [[7.6, lo], [7.6, -2.2], [8.1, -2]], STONE, { sides: 20 });
    lathe(b, x, z, Array.from({ length: N + 1 }, (_, k) => { const a = -.82 + k / N * (Math.PI / 2 + .82); return [Math.max(0, r * Math.cos(a)), cy + r * Math.sin(a)]; }), SILVER, { sides: 20 });
    // Panel seams of the ball.
    for (let k = 0; k < 20; k++) { const a = k / 20 * T; ribbon(k % 2 ? d : b, Array.from({ length: 11 }, (_, j) => { const f = -.8 + j / 10 * 2.2, q = (r + .03) * Math.cos(f); return [x + Math.cos(a) * q, cy + (r + .03) * Math.sin(f), z + Math.sin(a) * q]; }), .09, SEAM, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
    for (const f of [-.5, -.15, .2, .55, .9, 1.2]) ribbon(f === .2 ? b : d, Array.from({ length: 25 }, (_, k) => [x + Math.cos(k / 24 * T) * (r + .03) * Math.cos(f), cy + (r + .03) * Math.sin(f), z + Math.sin(k / 24 * T) * (r + .03) * Math.cos(f)]), .09, SEAM); }

  // South porch: a thin roof with roof lights on slim posts over the main doors.
  { slab(b, PORCH, 4.7, 0xc6cac8); slab(b, PORCH, 4.2, 0xb4b7b4, { down: true }); walls(PORCH, e => e.quad(b, 0, e.len, 4.2, 4.7, 0, WHITE));
    for (let k = 0; k < 5; k++) { const r = R(-4.4, 4.4, 21 + k * 3.2, 22.3 + k * 3.2); walls(r, e => e.quad(b, 0, e.len, 4.7, 5, 0, WHITE)); slab(b, r, 5, 0x6d8794); }
    for (const s of [-4.6, 4.6]) for (const t of [22, 28, 34]) for (const o of [0, 1.3]) { const p = at(s, t + o), y = ground(...p); addBox(b, p[0] - .17, p[0] + .17, y - 1, 4.2, p[1] - .17, p[1] + .17, 0x5a6467); }
    for (const t of [22, 27, 32]) { const p = at(0, t); addBox(b, p[0] - 1.6, p[0] + 1.6, 4.12, 4.2, p[1] - .12, p[1] + .12, LIT, GLOW, { bottom: true, top: false }); } }

  // Covered ramp west of the hall, climbing from the north gate to the court.
  { const E = edge([-22.2, -45], [-21.4, 3], 1), y = s => -8.9 + 8.9 * Math.min(1, s / 40), W = 2.7;
    for (let k = 0; k < 8; k++) { const s0 = k * 6, s1 = s0 + 6, P = (s, o, v) => E.p(s, v, o); b.pushQuad(0, P(s0, -W, y(s0)), P(s0, W, y(s0)), P(s1, W, y(s1)), P(s1, -W, y(s1)), PAVE, [0, 1, 0]);
      for (const w of [-W, W]) { b.pushQuad(0, P(s0, w, y(s0) - 4), P(s1, w, y(s1) - 4), P(s1, w, y(s1) + .9), P(s0, w, y(s0) + .9), 0xbdbfbb); b.pushQuad(0, P(s0, w * 1.12, y(s0) + 3.3), P(s1, w * 1.12, y(s1) + 3.3), P(s1, w * 1.12, y(s1) + 3.7), P(s0, w * 1.12, y(s0) + 3.7), WHITE); tube(b, [P(s0 + .2, w, y(s0)), P(s0 + .2, w, y(s0) + 3.4)], .08, GREY, { sides: 5 }); ribbon(d, [P(s0, w, y(s0) + 1.1), P(s1, w, y(s1) + 1.1)], .06, DARK); }
      for (const [o, u] of [[3.3, -1], [3.7, 1]]) b.pushQuad(0, P(s0, -W * 1.12, y(s0) + o), P(s0, W * 1.12, y(s0) + o), P(s1, W * 1.12, y(s1) + o), P(s1, -W * 1.12, y(s1) + o), u > 0 ? 0xc9cdcb : 0xb2b5b2, [0, u, 0]); if (k % 2) { const p = P(s0 + 3, 0, y(s0 + 3) + 3.24); addBox(b, p[0] - .1, p[0] + .1, p[1], p[1] + .05, p[2] - 1, p[2] + 1, LIT, GLOW, { bottom: true, top: false }); } } }
  // Round terraced court with ring paving and a leaning needle, seat arcs climbing to the north.
  { const [x, z, r] = COURT, y0 = -.35; lathe(b, x, z, [[r, -7], [r, y0]], STONE, { sides: 28 });
    const rr = [19.5, 17, 14.6, 12.2, 9.8, 7.4, 5, 2.6, 0]; for (let k = 0; k < 8; k++) lathe(b, x, z, [[rr[k], y0], [rr[k + 1], y0 + .001]], k % 2 ? PAVE2 : PAVE, { sides: k > 4 ? 14 : 22 });
    for (let k = 0; k < 8; k++) { const a = k / 8 * T; addBox(d, x + Math.cos(a) * 9 - .3, x + Math.cos(a) * 9 + .3, y0, y0 + .28, z + Math.sin(a) * 9 - .3, z + Math.sin(a) * 9 + .3, 0x5b5f61); }
    // White three-stage rocket standing on a blue grey plinth, and the grey ball at the museum wall behind it.
    const W = 0xd5d7d6; lathe(b, x, z, [[2.4, y0], [2.4, y0 + .55], [0, y0 + .56]], 0x5f7484, { sides: 14 });
    lathe(b, x, z, [[1.02, y0 + .55], [.98, 1.5], [.98, 5.2]], W, { sides: 12 }); lathe(b, x, z, [[.98, 5.2], [1.06, 5.25], [1.06, 6.1], [.82, 6.7], [.82, 8.6]], 0xbfc3c4, { sides: 12 }); lathe(b, x, z, [[.82, 8.6], [.88, 8.65], [.88, 9.6], [.76, 10], [.76, 14.6], [.7, 15.6], [.42, 17], [0, 17.7]], W, { sides: 12 });
    for (const y of [1.9, 6, 9.5, 12.2, 14.6]) lathe(d, x, z, [[1.0 - (y > 8 ? (y > 9.6 ? .22 : .1) : y > 6.5 ? .16 : -.07), y], [1.03 - (y > 8 ? (y > 9.6 ? .22 : .1) : y > 6.5 ? .16 : -.07), y + .09]], 0x6f777b, { sides: 12 });
    { const g = Math.atan2(4.2, 1.6); for (const [y, h, w] of [[4.3, .42, .3], [3.75, .42, .3], [3.2, .42, .3], [2.65, .42, .3], [1.6, .42, .3], [11.4, .3, .42]]) { const f = y > 9 ? .78 : 1; b.pushQuad(0, ...[[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => { const a = g + u * w * .7 / f; return [x + Math.cos(a) * (f + .012), y + v * h, z + Math.sin(a) * (f + .012)]; }), y > 9 ? 0x8a4a4c : 0x34393d, [Math.cos(g), 0, Math.sin(g)]); } }
    { const [u, w, q] = [-37, 21, 4.1]; lathe(b, u, w, Array.from({ length: 8 }, (_, k) => { const a = -1.1 + k / 7 * (Math.PI / 2 + 1.1); return [Math.max(0, q * Math.cos(a)), 4.6 + q * Math.sin(a)]; }), 0x7c8286, { sides: 16 }); lathe(b, u, w, [[2.4, y0 - 3], [2.1, 1.2]], 0x6d7377, { sides: 12 }); for (let k = 0; k < 8; k++) { const a = k / 8 * T; ribbon(d, Array.from({ length: 6 }, (_, j) => { const f = -1 + j / 5 * 2.4, m = (q + .02) * Math.cos(f); return [u + Math.cos(a) * m, 4.6 + (q + .02) * Math.sin(f), w + Math.sin(a) * m]; }), .07, 0x656b6f, { across: [-Math.sin(a), 0, Math.cos(a)] }); } }
    // Saucer craft tipped on its rim beside the porch.
    { const [u, w] = at(8.6, 33), n = [.35, .55, .76], X = [.91, 0, -.42], Y = [-.23, .83, -.5], ring = (r0, h, k) => { const a = k / 12 * T; return [0, 1, 2].map(i => [u, 1.75, w][i] + X[i] * Math.cos(a) * r0 + Y[i] * Math.sin(a) * r0 + n[i] * h); }; const Q = [[0, -.35], [1.2, -.3], [1.75, 0], [.85, .32], [.7, .6], [0, .85]]; for (let j = 0; j + 1 < Q.length; j++) for (let k = 0; k < 12; k++) b.pushQuad(j > 2 ? GLASS : 0, ring(...Q[j], k), ring(...Q[j], k + 1), ring(...Q[j + 1], k + 1), ring(...Q[j + 1], k), j > 2 ? 0x3d6a96 : k % 2 ? 0xc9ccca : 0xb4b9b8, n.map(v => v * (j ? 1 : -1))); }
    for (let k = 0; k < 6; k++) { const q = 21 + k * 2.7, h = y0 + .2 + k * .28, a0 = -2.15 + k * .03, a1 = -1.02 - k * .02, S = 7; for (let j = 0; j < S; j++) { const u = a0 + (a1 - a0) * j / S, v = a0 + (a1 - a0) * (j + 1) / S, P = (w, m, o) => [x + Math.cos(w) * m, o, z + Math.sin(w) * m]; b.pushQuad(0, P(u, q, h), P(u, q + 1.2, h), P(v, q + 1.2, h), P(v, q, h), PAVE, [0, 1, 0]); b.pushQuad(0, P(u, q, h - 2.2), P(u, q, h), P(v, q, h), P(v, q, h - 2.2), 0x96918a); } } }

  // Weather museum: a crescent whose pale ribbed wall and roof slope down to the north, two rows of slot windows.
  { const S = 22, H = 4.6, y0 = -2.6, HT = j => 10.2 - 5.4 * j / 22, P = (r, a, y) => { const p = arc(r, a); return [p[0], y, p[1]]; }, w = t => .35 + .65 * Math.sin(Math.min(1, t * 2.6) * Math.PI / 2), ang = j => A0 + (A1 - A0) * j / S, ri = j => CR - (CR - CI) * w(Math.min(j / S * 1.6, (1 - j / S) * 1.3));
    for (let j = 0; j < S; j++) { const a = ang(j), c = ang(j + 1), m = (a + c) / 2, nr = [Math.cos(m), 0, Math.sin(m)], ni = nr.map(v => -v), r0 = ri(j), r1 = ri(j + 1), h0 = HT(j), h1 = HT(j + 1), sl = [Math.cos(m) * .02, 1, Math.sin(m) * .02];
      b.pushQuad(0, P(CR, a, -13), P(CR, a, h0), P(CR, c, h1), P(CR, c, -13), j % 3 ? 0xb3beba : 0xa9b6b2, nr); b.pushQuad(0, P(r0, a, h0 - .35), P(CR, a, h0 - .35), P(CR, c, h1 - .35), P(r1, c, h1 - .35), j < 8 ? 0x9da5a4 : ROOF, sl);
      const inn = (k, t, y, o = 0) => { const q = P(r0 + (r1 - r0) * t - o, a + (c - a) * t, y); return q; }, top = t => h0 + (h1 - h0) * t, open = j > 13 && j < 19, y1 = open ? 3.4 : -.4;
      b.pushQuad(0, inn(0, 0, y1), inn(0, 0, h0 - .3), inn(0, 1, h1 - .3), inn(0, 1, y1), AQUA, ni); b.pushQuad(0, inn(0, 0, h0 - .3, .12), inn(0, 0, h0 + .1, .12), inn(0, 1, h1 + .1, .12), inn(0, 1, h1 - .3, .12), 0x3e474b, ni); b.pushQuad(0, inn(0, 0, h0 + .1, .12), P(r0 + .3, a, h0 + .1), P(r1 + .3, c, h1 + .1), inn(0, 1, h1 + .1, .12), 0x3e474b, [0, 1, 0]); b.pushQuad(0, inn(0, 0, -10), inn(0, 0, -.4), inn(0, 1, -.4), inn(0, 1, -10), 0x8d908c, ni);
      if (open) { const lit = j % 2; b.pushQuad(lit ? GLOW : GLASS, inn(0, 0, -.4, -1.2), inn(0, 0, 3.4, -1.2), inn(0, 1, 3.4, -1.2), inn(0, 1, -.4, -1.2), lit ? LIT : GL, ni); b.pushQuad(0, inn(0, 0, 3.4), inn(0, 0, 3.4, -1.2), inn(0, 1, 3.4, -1.2), inn(0, 1, 3.4), 0x6a7374, [0, -1, 0]); const p = inn(0, 0, 0, .05); addBox(b, p[0] - .16, p[0] + .16, -.6, 3.4, p[2] - .16, p[2] + .16, 0x8d9594); }
      else for (const [u, v] of j > 8 && j < 14 ? [[.6, 2.4], [3.6, 5.4]] : []) for (const t of [.12, .37, .62, .87]) { if (v > top(t) - .8) continue; b.pushQuad(GLASS, inn(0, t - .045, u, .03), inn(0, t - .045, v, .03), inn(0, t + .045, v, .03), inn(0, t + .045, u, .03), 0x3d5058, ni); }
      for (let q = 1; q < 6; q += 2) d.pushQuad(0, inn(0, q / 6 - .01, y1, .03), inn(0, q / 6 - .01, top(q / 6) - .3, .03), inn(0, q / 6 + .01, top(q / 6) - .3, .03), inn(0, q / 6 + .01, y1, .03), 0x93a29f, ni);
      for (const y of [1, 3.4]) if (j < 15) d.pushQuad(0, P(CR + .03, a, y0 - 1 + y), P(CR + .03, a, y0 - .5 + y), P(CR + .03, c, y0 - .5 + y), P(CR + .03, c, y0 - 1 + y), GL, nr); }
    for (const j of [0, S]) { const a = ang(j), r = ri(j); b.pushQuad(0, P(r, a, -10), P(r, a, HT(j)), P(CR, a, HT(j)), P(CR, a, -10), 0xb3beba); }
    for (let k = 0; k < 7; k++) for (let i = 0; i < 2; i++) { const an = 2.5 - k * .052, p = P(43 + i * 4.6, an, HT((an - A0) / (A1 - A0) * S) - .35); b.pushQuad(0, [p[0] - 1.7, p[1] + .9, p[2] - .7], [p[0] + 1.7, p[1] + .9, p[2] - .7], [p[0] + 1.7, p[1] + .25, p[2] + .7], [p[0] - 1.7, p[1] + .25, p[2] + .7], 0x323b47, [0, 1, .4]); }
    { const p = P(47.5, Math.PI + .02, HT((Math.PI + .02 - A0) / (A1 - A0) * S) - .5); lathe(b, p[0], p[2], [[2.4, p[1]], [2.4, p[1] + 1.1], [2, p[1] + 1.1]], GREY, { sides: 18 }); } for (let k = 0; k < 5; k++) { const an = 2.98 - k * .075, p = P(48, an, HT((an - A0) / (A1 - A0) * S) - .5); addBox(b, p[0] - 1.6, p[0] + 1.6, p[1], p[1] + 1.5, p[2] - 1, p[2] + 1, 0x7f878b); } }

  // Saucer sculpture on its orange play circle.
  const ux = -43, uz = -19, uy = ground(ux, uz) + .3; lathe(b, ux, uz, [[8, uy - 3], [8, uy], [4.6, uy + .02]], 0x5f7d4c, { sides: 18 }); lathe(b, ux, uz, [[4.6, uy + .02], [0, uy + .05]], 0xb9764a, { sides: 12 });
  lathe(b, ux, uz, [[.3, uy + 1.6], [1.2, uy + 1.7], [2.6, uy + 2.25], [2.7, uy + 2.4], [1.5, uy + 2.85], [1.15, uy + 2.95]], SILVER, { sides: 14 }); lathe(b, ux, uz, [[1.15, uy + 2.95], [1, uy + 3.4], [.55, uy + 3.75], [0, uy + 3.85]], GL, { sides: 12, bucket: GLASS });
  for (let i = 0; i < 3; i++) { const a = i / 3 * T; tube(b, [[ux + Math.cos(a) * 1.2, uy + 1.75, uz + Math.sin(a) * 1.2], [ux + Math.cos(a) * 1.9, uy - .3, uz + Math.sin(a) * 1.9]], .07, DARK, { sides: 5 }); }
  L.top = 0; const cres = (j0, j1) => { const p = []; for (let j = j0; j <= j1; j += 2) p.push(arc(CR, A0 + (A1 - A0) * j / 22)); for (let j = j1; j >= j0; j -= 2) p.push(arc(41, A0 + (A1 - A0) * j / 22)); return p; };
  L.site = { vault: VAULT.map(q1), east: EAST.map(q1), link: LINK, porch: PORCH.map(q1), cres: [cres(2, 8), cres(8, 14), cres(14, 20)].map(r => r.map(q1)), arc };
  return L;
}
