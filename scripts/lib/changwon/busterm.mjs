// Changwon bus terminal: glass waiting hall on the avenue under a flared roof that widens over the boarding side.
import { addBox, addStrut, edge, walls, slab, ringArea, GLASS, GLOW } from '../leveled-kit.mjs';
import { panels, fin, parapet, plant, steps, poles, curtain, rect } from './modern.mjs';
import { column, turn } from './giwa.mjs';

const WHITE = 0xd4d3cd, GREY = 0xa2a8aa, STONE = 0xada89d, FRAME = 0xbbc3c5, PANE = 0x5d7b88, TEAL = 0x3f7584, WARM = 0xa9a28f, low = -7, y0 = .35;

// Three letters of the word for terminal as strokes on a unit square, our own drawing.
const NAME = [
  [[.08, .84, .5, .84], [.08, .56, .46, .56], [.08, .28, .54, .28], [.08, .84, .08, .28], [.84, .98, .84, .02], [.6, .56, .84, .56]],
  [[.1, .82, .54, .82], [.54, .82, .54, .26], [.54, .26, .1, .26], [.1, .26, .1, .82], [.84, .98, .84, .02]],
  [[.1, .96, .1, .56], [.1, .56, .52, .56], [.84, .98, .84, .5], [.6, .74, .84, .74], [.18, .42, .84, .42], [.84, .42, .84, .22], [.84, .22, .18, .22], [.18, .22, .18, .02], [.18, .02, .88, .02]],
];

export function busterm(L) {
  const { b, d } = L, X0 = -27, X1 = 31, F = 7.4, B = -11;
  // Hall: two high floors of glass on the avenue, panelled ends, glass and doors to the bays.
  const front = edge([22, F], [-18, F], 1); front.quad(b, 0, front.len, low, y0, .05, STONE);
  curtain(L, front, 0, front.len, y0, 11, { step: 2, rows: 5, depth: 0, glass: 0x6c8c98, frame: FRAME, lit: (c, r) => r < 2 ? c % 4 !== 1 : r === 3 && c % 5 < 2, glow: WARM }); fin(b, front, 0, front.len, 5, 5.7, 0, .4, WHITE);
  for (let i = 0; i <= 8; i++) { const x = -18 + i * 5; column(b, x, F + 1.5, low, 12.97, .3, WHITE, 8); }
  for (const [p, q] of [[-18, X0], [X1, 22]]) { const e = edge([p, F + .5], [q, F + .5], 1); panels(L, e, 0, e.len, low, 11.6, WHITE, { w: 2.25, h: 1.3 }); for (const y of [1.3, 6.6]) for (let k = 0; k < 2; k++) { const s = 1.1 + k * 3.9; e.quad(b, s, s + 2.9, y, y + 2.6, .05, k || y > 5 ? PANE : WARM, k || y > 5 ? GLASS : GLOW); fin(d, e, s + 1.4, s + 1.5, y, y + 2.6, .05, .14, FRAME); fin(b, e, s - .1, s + 3, y - .2, y, 0, .2, GREY); } }
  for (const x of [-18, 22]) b.pushQuad(0, [x, low, F], [x, 11.6, F], [x, 11.6, F + .5], [x, low, F + .5], WHITE, [x > 0 ? -1 : 1, 0, 0]);
  for (const [x, s] of [[X0, -1], [X1, 1]]) { const e = edge([x, s > 0 ? B : F + .5], [x, s > 0 ? F + .5 : B], 1); panels(L, e, 0, e.len, low, 11.6, WHITE, { w: 2.3, h: 1.3 }); for (const y of [1.3, 6.6]) for (let k = 0; k < 3; k++) { const c = 2 + k * 5.6; e.quad(b, c, c + 3.4, y, y + 2.6, .05, PANE, GLASS); fin(d, e, c + 1.65, c + 1.75, y, y + 2.6, .05, .14, FRAME); fin(b, e, c - .1, c + 3.5, y - .2, y, 0, .2, GREY); } }
  const back = edge([X0, B], [X1, B], 1); back.quad(b, 0, back.len, low, y0, .05, STONE); curtain(L, back, 0, back.len, y0, 4.6, { step: 2.3, rows: 2, depth: 0, glass: 0x6c8c98, frame: FRAME, lit: (c) => c % 3 !== 2, glow: WARM }); panels(L, back, 0, back.len, 4.6, 11.6, WHITE, { w: 2.9, h: 1.4 });
  for (let i = 0; i < 9; i++) { back.quad(b, 2.4 + i * 6.2, 6.4 + i * 6.2, 7, 9.2, .05, PANE, GLASS); fin(d, back, 4.35 + i * 6.2, 4.45 + i * 6.2, 7, 9.2, .05, .14, FRAME); }
  slab(b, rect(X0, X1, B, F + .5), 11.6, 0x9b9d99);
  // Flared roof plate over everything, thicker at the avenue. Outline follows the map footprint.
  const R = [[48, -21.6], [-41, -21.6], [-29, -1.4], [-29, 11.2], [33, 11.2], [33, -1.4]], s = ringArea(R) > 0 ? 1 : -1;
  const roofY = ([, z]) => 9.8 + (z + 21.6) / 32.8 * 3.4, tk = ([, z]) => .75 + (z + 21.6) / 32.8 * .75;
  const tri = [[0, 1, 2], [0, 2, 5], [2, 3, 4], [2, 4, 5]]; for (const t of tri) { const u = t.map(i => [R[i][0], roofY(R[i]) + tk(R[i]), R[i][1]]), v = t.map(i => [R[i][0], roofY(R[i]), R[i][1]]); b.pushTri(0, ...u, 0xa7b3b7, [0, 1, 0]); b.pushTri(0, ...v, 0xbdbeb9, [0, -1, 0]); }
  R.forEach((p, i) => { const q = R[(i + 1) % 6], e = edge(p, q, s), n = [0, 1, 0].map((_, k) => e.p(0, 0, 1)[k] - e.p(0, 0, 0)[k]); b.pushQuad(0, [p[0], roofY(p), p[1]], [p[0], roofY(p) + tk(p), p[1]], [q[0], roofY(q) + tk(q), q[1]], [q[0], roofY(q), q[1]], WHITE, n); });
  const fr = edge([33, 11.22], [-29, 11.22], 1); fr.quad(b, 0, fr.len, 13.3, 13.65, .02, TEAL);
  const width = z => z < -1.4 ? [-41 + (z + 21.6) * .594, 48 - (z + 21.6) * .743] : [-29, 33]; for (let i = 1; i < 28; i++) { const z = -21.6 + i * 1.17, [a, c] = width(z), y = roofY([0, z]) + tk([0, z]); d.pushQuad(0, [a, y + .01, z], [a, y + .1, z + .05], [c, y + .1, z + .05], [c, y + .01, z], 0x93a0a5, [0, .8, -1]); d.pushQuad(0, [a, y + .01, z + .1], [a, y + .1, z + .05], [c, y + .1, z + .05], [c, y + .01, z + .1], 0x93a0a5, [0, .8, 1]); }
  // Clerestory closing the walls up to the sloping plate.
  front.quad(b, 0, front.len, 11, 11.6, 0, WHITE); { const e = edge([X1, F + .45], [X0, F + .45], 1); e.quad(b, 0, e.len, 11.6, 12.83, 0, PANE, GLASS); for (let i = 0; i <= 29; i++) fin(i % 3 ? d : b, e, Math.max(0, i * 2 - .06), Math.min(e.len, i * 2 + .06), 11.6, 12.83, 0, .1, FRAME); }
  for (const [x, k] of [[X0, -1], [X1, 1]]) b.pushTri(0, [x, 11.6, -4.2], [x, 11.6, F + .5], [x, 12.86, F + .5], WHITE, [k, 0, 0]);
  // Name on the roof edge.
  NAME.forEach((g, i) => { for (const [u0, v0, u1, v1] of g) { const l = Math.hypot(u1 - u0, v1 - v0), ux = (u1 - u0) / l * .065, uy = (v1 - v0) / l * .065, at = (u, v) => [-3.4 + (i * 1.25 + u) * 3, 15 + v * 3, 9.4]; b.pushQuad(GLOW, at(u0 - ux - uy, v0 - uy + ux), at(u1 + ux - uy, v1 + uy + ux), at(u1 + ux + uy, v1 + uy - ux), at(u0 - ux + uy, v0 - uy - ux), TEAL, [0, 0, 1]); } });
  for (const y of [15.4, 17.2]) addBox(b, -3.6, 7.6, y, y + .1, 9.2, 9.3, GREY); for (const x of [-3.4, 1.8, 7.3]) { addBox(b, x - .07, x + .07, 14.3, 17.8, 9.15, 9.3, GREY); addStrut(d, [x, 17.4, 9.2], [x, 14, 6.4], .05, GREY); }
  // Boarding side: raised platform, forked columns, bay islands with barriers and blank bay boards.
  addBox(b, -36, 43, low, y0, -17.4, B, STONE); for (let i = 0; i < 26; i++) addBox(d, -35 + i * 3, -33 + i * 3, y0, y0 + .02, -16.9, -16.5, 0xb99c4c);
  for (let i = 0; i < 9; i++) { const x = -34 + i * 9.4, z = -17.9, y = roofY([0, z]); addBox(b, x - .3, x + .3, low, 6.6, z - .3, z + .3, WHITE, 0, { top: false }); for (const k of [-1, 1]) addStrut(b, [x, 6.5, z], [x + k * 2.6, y + .05, z], .17, WHITE); addStrut(b, [x, 6.5, z], [x, roofY([0, -13]) + .05, -13], .15, WHITE); }
  for (let i = 0; i < 13; i++) { const x = -33.5 + i * 6.1; addBox(b, x - .55, x + .55, low, y0 - .05, -25, -17.4, 0xb7b3a8);
    addBox(b, x - .04, x + .04, y0, 1.35, -18.6, -17.4, 0xb8a04a); addBox(b, x - .05, x + .05, y0, 3.1, -17.35, -17.25, GREY); addBox(b, x - .5, x + .5, 3.1, 3.9, -17.38, -17.22, TEAL); addBox(d, x - .3, x + .3, 3.25, 3.75, -17.42, -17.2, WHITE);
    if (i < 12) { const m = x + 3.05; addBox(b, m - 1.4, m + 1.4, y0 + .95, y0 + 1.03, -17.36, -17.28, GREY); for (const k of [-1.4, 1.4]) addBox(b, m + k - .04, m + k + .04, y0, y0 + 1.03, -17.36, -17.28, GREY); if (i % 2) addBox(b, m - .9, m + .9, roofY([0, -14]) - .12, roofY([0, -14]) - .02, -14.2, -13.9, WARM, GLOW, { bottom: true, top: false }); for (const v of [.42, .5]) addBox(d, m - 1.1, m + 1.1, y0 + v * .9, y0 + v * .9 + .05, -12.9, -12.4, 0x5f8791); for (const k of [-.9, .9]) addBox(d, m + k - .04, m + k + .04, y0, y0 + .45, -12.85, -12.45, GREY); } }
  // Avenue side: terrace, stair, door canopy, lamps, flag poles.
  addBox(b, -28.6, 32.6, low, y0, F, 12.4, STONE); steps(b, -20, 24, 12.4, y0, 2, 1, 0xb8b3a8, .4, .15); for (let i = 1; i < 21; i++) addBox(d, -28.6 + i * 2.9, -28.56 + i * 2.9, y0, y0 + .012, F + .5, 12.4, 0x8d887d);
  addBox(b, -6, 10, 3.9, 4.35, F, F + 5.6, WHITE, 0, { bottom: true }); addBox(b, -6.02, 10.02, 4, 4.25, F + 5.58, F + 5.66, TEAL); for (const x of [-4.6, 8.6]) column(b, x, F + 4.9, low, 3.9, .17, GREY, 8); for (const x of [-2.5, 2, 6.5]) addBox(b, x - .4, x + .4, 3.83, 3.88, F + 2.6, F + 2.95, WARM, GLOW, { bottom: true, top: false });
  for (let i = 0; i <= 6; i++) fin(d, front, 13 + i * 2.2, 13.1 + i * 2.2, y0, 2.9, .02, .16, 0x6d7678);
  for (const x of [-24, 28]) { addBox(b, x - .07, x + .07, -1, 4.6, 14, 14.14, 0x6c7072); addBox(b, x - .5, x + .5, 4.6, 4.72, 13.9, 14.24, 0x6c7072); addBox(b, x - .42, x + .42, 4.54, 4.6, 13.95, 14.2, WARM, GLOW, { bottom: true, top: false }); }
  // Roof machines on low stands.
  for (const [x, z] of [[-14, -4], [-4, -6], [16, -5]]) { const y = roofY([0, z]) + .7; plant(L, x, z, y, 5, 4, 2.3); }
  turn(L, 34);
}
