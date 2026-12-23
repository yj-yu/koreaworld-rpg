// Changwon Jungang station: long glazed waiting hall under a sweeping metal roof, tracks behind it.
import { addBox, addStrut, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { panels, fin, sheet, steps } from './modern.mjs';
import { column, turn } from './giwa.mjs';

const WHITE = 0xd2d2cd, GREY = 0x9ba2a5, FRAME = 0xb9c0c2, DARK = 0x5d6568, STONE = 0xaeaaa1;

export function jungang(L) {
  const { b, d } = L, X0 = -43.5, X1 = 28.2, Z0 = -14.4, Z1 = 8.4, low = -9;
  // Roof line: a long wave, lowest over the west end, highest over the entrance.
  const y = u => 12.2 + 4.6 * Math.sin(Math.PI * (u * .92 + .02)) ** 1.5 + 1.8 * u, U = x => (x + 47.5) / 80;
  const roof = (u, v) => { const x = -47.5 + u * 80, z = 14.2 - v * 31.5; return [x, y(u) + 1.7 * (1 - v) ** 1.6 - .9 * v * v, z]; }, under = (x, z) => roof(U(x), (14.2 - z) / 31.5)[1] - .55;
  sheet(b, roof, 24, 7, .6, 0xc2c8ca, 0xa9adad, WHITE);
  for (let i = 1; i < 64; i++) for (let j = 0; j < 5; j++) { const u = i / 64, p = roof(u, j / 5), q = roof(u, (j + 1) / 5); for (const m of [-1, 1]) d.pushQuad(0, [p[0] + m * .06, p[1] + .01, p[2]], [q[0] + m * .06, q[1] + .01, q[2]], [q[0], q[1] + .12, q[2]], [p[0], p[1] + .12, p[2]], 0xa3aaad, [m, .7, 0]); }
  // Slot skylights along the crest.
  for (let i = 0; i < 5; i++) { const x = -26 + i * 9.5, a = roof(U(x), .42), c = roof(U(x), .72); for (const [w, h, hex, k] of [[1.1, .3, GREY, 0], [.85, .36, 0x7c949d, GLASS]]) { b.pushQuad(k, [x - w, a[1] + h, a[2]], [x + w, roof(U(x + w), .42)[1] + h, a[2]], [x + w, roof(U(x + w), .72)[1] + h, c[2]], [x - w, roof(U(x - w), .72)[1] + h, c[2]], hex, [0, 1, 0]); if (!k) for (const s of [-1, 1]) b.pushQuad(0, [x + s * w, a[1] - .3, a[2]], [x + s * w, roof(U(x + s * w), .42)[1] + h, a[2]], [x + s * w, roof(U(x + s * w), .72)[1] + h, c[2]], [x + s * w, c[1] - .3, c[2]], GREY, [s, 0, 0]); } }
  // Glass box: town side fully glazed, track side glazed above a panelled floor.
  const tall = (e, z, from, lit) => { const n = Math.round(e.len / 3.6), w = e.len / n; e.quad(b, 0, e.len, low, from, .02, STONE);
    for (let i = 0; i < n; i++) {
      const p = e.p(i * w, 0), q = e.p((i + 1) * w, 0), ha = under(p[0], p[2]), hc = under(q[0], q[2]); b.pushQuad(GLASS, [p[0], from, p[2]], [p[0], ha, p[2]], [q[0], hc, q[2]], [q[0], from, q[2]], 0x7b949e, z);
      for (let m = 0; m < 3; m++) { const s = i * w + m * w / 3, r = e.p(s, 0), h = under(r[0], r[2]); fin(m ? d : b, e, s - (m ? .04 : .09), s + (m ? .04 : .09), from, h, 0, m ? .1 : .26, FRAME); }
      for (let v = from + 2.4, k = 0; v < Math.min(ha, hc) - .3; v += 2.4, k++) { fin(k === 1 ? b : d, e, i * w, (i + 1) * w, v - .05, v + (k === 1 ? .3 : .05), 0, .12, k === 1 ? WHITE : FRAME); if (lit && k < 3 && (i * 5 + k * 3) % 7 < 3) e.quad(b, i * w + .12, i * w + w * 2 / 3 - .05, v - 2.3, v - .1, .02, 0x82959b, GLOW); } } };
  tall(edge([X1, Z1], [X0, Z1], 1), [0, 0, 1], .5, 1); tall(edge([X0, Z0], [X1, Z0], 1), [0, 0, -1], 5.2, 1);
  const rear = edge([X0, Z0 + .01], [X1, Z0 + .01], 1); panels(L, rear, 0, rear.len, .5, 5.2, WHITE, { w: 3.6, h: 1.17, o: .04 }); for (let i = 0; i < 9; i++) { const s = 4 + i * 8; e2(L, rear, s); }
  tall(edge([X0, Z1], [X0, Z0], 1), [-1, 0, 0], .5, 0); tall(edge([X1, Z0], [X1, Z1], 1), [1, 0, 0], .5, 0);
  // Round columns standing outside the glass, branching to the eave.
  for (let i = 0; i < 9; i++) { const x = -44 + i * 9; const h = under(x, 11.6); column(b, x, 11.6, low, h - 3, .36, WHITE, 10); for (const s of [-1, 1]) addStrut(b, [x, h - 3.1, 11.6], [x + s * 2.4, under(x + s * 2.4, 12.8) + .05, 12.8], .13, WHITE); addStrut(b, [x, h - 3.1, 11.6], [x, under(x, 8.9) + .05, 8.9], .13, WHITE); addBox(d, x - .5, x + .5, -.1, .35, 11.1, 12.1, STONE); }
  // Downlights in the eave.
  for (let i = 0; i < 18; i++) { const x = -42 + i * 4.2, h = under(x, 10); addBox(b, x - .2, x + .2, h - .12, h - .06, 9.8, 10.2, 0xe8ebe6, GLOW, { bottom: true, top: false }); }
  // Entrance: projecting glass porch, blank sign, canopy, doors.
  const E = 2; addBox(b, E - 8.5, E + 8.5, 4.6, 5.3, 8.4, 17.6, WHITE, 0, { bottom: true }); for (const x of [-7.6, 7.6]) addBox(b, E + x - .3, E + x + .3, low, 4.6, 16.6, 17.2, GREY); addBox(b, E - 8, E + 8, 4.54, 4.58, 15.9, 16.2, 0xe8ebe6, GLOW, { bottom: true });
  addBox(b, E - 6.5, E + 6.5, .5, 4.2, 8.4, 11, 0x6f8791, GLASS); addBox(b, E - 6.7, E + 6.7, 4.1, 4.6, 8.4, 11.2, GREY); for (let i = 0; i <= 8; i++) addBox(i % 2 ? d : b, E - 6.5 + i * 1.625 - .06, E - 6.5 + i * 1.625 + .06, .5, 4.2, 10.95, 11.1, FRAME); addBox(d, E - 6.5, E + 6.5, 2.7, 2.8, 10.97, 11.09, FRAME);
  addBox(b, E - 9, E + 9, 9.2, 11, 8.62, 8.95, 0x3f5866, 0, { bottom: true }); addBox(b, E - 9, E + 9, 8.98, 9.1, 8.7, 8.95, 0xe8ebe6, GLOW, { bottom: true });
  // Plinth, front terrace and steps, ramp.
  addBox(b, X0 - 2, X1 + 2, low, .5, Z0 + .2, 13.4, STONE); addBox(b, E - 13, E + 13, low, .49, 13.4, 18.4, STONE); steps(b, E - 11, E + 11, 18.4, .49, 3, 1, 0xb7b3aa, .4, .16); for (let i = 0; i < 30; i++) addBox(d, X0 - 2 + i * 2.6, X0 - 1.96 + i * 2.6, .5, .512, Z1, 13.4, 0x8c8981);
  for (const [a, c] of [[X0 - 1.6, E - 13], [E + 13, X1 + 1.6]]) { addBox(b, a, c, 1.42, 1.5, 13.2, 13.28, FRAME); for (let i = 0; i <= 14; i++) addBox(d, a + (c - a) * i / 14 - .03, a + (c - a) * i / 14 + .03, .5, 1.42, 13.2, 13.28, FRAME); addBox(d, a, c, .95, .99, 13.2, 13.26, FRAME); }
  // Lift and stair core on the track side.
  addBox(b, 14, 22, low, 12, Z0 - 3, Z0 + .1, WHITE); for (let i = 1; i < 10; i++) addBox(d, 13.98, 22.02, i * 1.2, i * 1.2 + .04, Z0 - 3.02, Z0, 0x8f9493, 0, { top: false }); addBox(b, 16, 20, .5, 3.2, Z0 - 3.06, Z0 - 2.9, 0x5f747e, GLASS); addBox(b, 13.7, 22.3, 12, 12.4, Z0 - 3.3, Z0 + .1, GREY);
  // Lamps on the forecourt edge.
  for (const x of [-36, -20, 20]) { addBox(b, x - .08, x + .08, -2, 5, 17, 17.16, DARK); addBox(b, x - .7, x + .7, 5, 5.14, 16.9, 17.26, DARK); addBox(b, x - .6, x + .6, 4.94, 5, 16.95, 17.2, 0xe8ebe6, GLOW, { bottom: true }); }
  turn(L, 56.5);
}

/** One service opening on the track side. */
function e2({ b, d }, e, s) { e.quad(b, s - 1.4, s + 1.4, .6, 3.4, .07, s % 3 < 1 ? 0x82959b : 0x67808a, s % 3 < 1 ? GLOW : GLASS); fin(d, e, s - .05, s + .05, .6, 3.4, .07, .14, FRAME); fin(b, e, s - 1.6, s + 1.6, 3.4, 3.65, .04, .5, GREY); }
