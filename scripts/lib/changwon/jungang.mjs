// Changwon Jungang station: long flat roofed hall beside the tracks. Aerial views (viewed only) show a flat pale roof
// with three sunk plant wells, a round skylight unit, a lower front bay on the south half and a long sloping
// lilac grey canopy over the entrance on the north half; those follow here. Heights, facade and colours of walls are estimated.
import { addBox, addStrut, slab, edge, lathe, GLASS, GLOW } from '../leveled-kit.mjs';
import { curtain, panels, fin, sheet, plant, steps } from './modern.mjs';
import { column, turn } from './giwa.mjs';

const WHITE = 0xd2d2cd, GREY = 0x9ba2a5, FRAME = 0xb9c0c2, DARK = 0x5d6568, STONE = 0xaeaaa1, PALE = 0xc1c1ba, LILAC = 0xa7a2ae;
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Local +z faces the town, +x runs south-east along the tracks. */
export function jungang(L) {
  const { b, d } = L, low = -9, H = 14, X0 = -41.3, X1 = 34.2, ZB = -9.8, lit = (c, r) => r < 3 && (c * 5 + r * 3) % 7 < 2;
  const glass = (p, q, y0, y1, o = {}) => { const e = edge(p, q, 1); e.quad(b, 0, e.len, low, y0, .02, STONE); curtain(L, e, 0, e.len, y0, y1, { step: 1.8, rows: 5, glass: 0x7b949e, frame: FRAME, depth: 0, major: 4, lit, ...o }); fin(b, e, 0, e.len, y1, H + .8, 0, .35, WHITE); return e; };
  // Town side: main wall, stepped forward on the south half.
  glass([-1, 2.2], [X0, 2.2], .5, 12.4); glass([29.2, 8.6], [-1, 8.6], .5, 12.4); glass([X1, .4], [29.2, .4], .5, 12.4, { lit: null });
  { const e = edge([-1, 8.6], [-1, 2.2], 1); panels(L, e, 0, e.len, .5, H + .8, WHITE, { w: 2.1, h: 1.2 }); e.quad(b, 0, e.len, low, .5, .02, STONE); }
  { const e = edge([29.2, .4], [29.2, 8.6], 1); e.quad(b, 0, e.len, low, .5, .02, STONE); curtain(L, e, 0, e.len, .5, 12.4, { step: 2, rows: 5, glass: 0x7b949e, frame: FRAME, depth: 0 }); fin(b, e, 0, e.len, 12.4, H + .8, 0, .35, WHITE); }
  for (const [p, q] of [[[X0, 2.2], [X0, ZB]], [[X1, ZB], [X1, .4]]]) { const e = edge(p, q, 1); e.quad(b, 0, e.len, low, .5, .02, STONE); panels(L, e, 0, e.len, .5, H + .8, WHITE, { w: 2.4, h: 1.2 }); e.quad(b, 3, e.len - 3, 5, 11, .04, 0x67808a, GLASS); for (let i = 1; i < 4; i++) fin(d, e, 3 + i * (e.len - 6) / 4 - .05, 3 + i * (e.len - 6) / 4 + .05, 5, 11, .04, .14, FRAME); fin(b, e, 2.8, e.len - 2.8, 11, 11.25, .02, .4, GREY); }
  { const e = edge([X0, ZB], [X1, ZB], 1); e.quad(b, 0, e.len, low, .5, .02, STONE); panels(L, e, 0, e.len, .5, H + .8, WHITE, { w: 3.6, h: 1.17 }); for (let i = 0; i < 14; i++) { const s = 3.5 + i * 5.2; e.quad(b, s - 1.9, s + 1.9, 9.3, 12.2, .05, i % 4 === 1 ? 0x82959b : 0x67808a, i % 4 === 1 ? GLOW : GLASS); fin(d, e, s - .05, s + .05, 9.3, 12.2, .05, .13, FRAME); fin(b, e, s - 2.1, s + 2.1, 12.2, 12.4, .02, .4, GREY); } }
  // Flat roof with a parapet and three plant wells.
  const wells = [[X0 + .9, -22, -8.9, -.6], [-5, 13, -7.8, 1.6], [15.5, X1 - .8, -8.9, -.3]], out = [[X0, ZB], [X1, ZB], [X1, .4], [29.2, .4], [29.2, 8.6], [-1, 8.6], [-1, 2.2], [X0, 2.2]], W = 11.6;
  slab(b, out, H, PALE, { holes: wells.map(w => rect(...w)) });
  out.forEach((p, i) => { const e = edge(p, out[(i + 1) % 8], 1); e.bar(b, 0, e.len, H, H + .8, -.35, .02, WHITE); e.quad(b, 0, e.len, H, H + .8, -.35, WHITE); });
  wells.forEach(([x0, x1, z0, z1], n) => { slab(b, rect(x0, x1, z0, z1), W, 0x9d8b6a); rect(x0, x1, z0, z1).forEach((p, i, r) => { const e = edge(p, r[(i + 1) % 4], -1); e.quad(b, 0, e.len, W, H, 0, 0xaeb0aa); e.bar(b, 0, e.len, H, H + .45, -.3, 0, WHITE); }); const c = (x0 + x1) / 2, m = (z0 + z1) / 2; for (let i = 0; i < 4; i++) plant(L, n ? x0 + 2.6 : x1 - 2 - i * 2.4, n ? z0 + 1.6 + i * 2 : m + (i % 2) * 2 - 1, W, n ? 2.8 : 1.7, 1.5, 1.4, 0xbfc1bc); for (let k = 1; k < 8; k++) addBox(d, x0 + (x1 - x0) * k / 8 - .04, x0 + (x1 - x0) * k / 8 + .04, W, W + .05, z0, z1, 0x877655); addStrut(d, [c, W + .2, z0], [c, W + .2, z1], .12, GREY); });
  // Round skylight unit between the wells.
  lathe(b, -15.4, -3.9, [[4.5, H], [4.5, H + .9], [4.1, H + 1]], WHITE, { sides: 28 }); lathe(b, -15.4, -3.9, [[4.1, H + 1], [3.1, H + 1.7], [1.6, H + 2.1], [0, H + 2.2]], 0x6d8583, { sides: 28, bucket: GLASS }); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); addStrut(i % 2 ? d : b, [-15.4 + c * 4.1, H + 1.04, -3.9 + s * 4.1], [-15.4 + c * 1.6, H + 2.14, -3.9 + s * 1.6], .06, FRAME); }

  // Entrance canopy: a long tapering sheet, higher toward the hall, tied back by beams over an open slot.
  const cp = (u, v) => { const x = -38.6 + u * 38, zi = 4.2 + u * 3.8, zo = 12.3 + u * 2.7; return [x, 12.6 - v * 2.2, zi + v * (zo - zi)]; };
  sheet(b, (u, v) => cp(u, 1 - v), 8, 2, .55, LILAC, 0xb9b8ba, WHITE); for (let i = 1; i < 20; i++) { const p = cp(i / 20, 0), q = cp(i / 20, 1); d.pushQuad(0, [p[0] - .05, p[1] + .03, p[2]], [p[0] + .05, p[1] + .03, p[2]], [q[0] + .05, q[1] + .03, q[2]], [q[0] - .05, q[1] + .03, q[2]], 0x8f8b97, [0, 1, .2]); }
  for (let i = 0; i < 8; i++) { const u = .06 + i * .125, p = cp(u, 0), q = cp(u, .82); addBox(b, p[0] - .2, p[0] + .2, 11.9, 12.5, 2.2, p[2] + .2, WHITE, 0, { bottom: true }); column(b, q[0], q[2], low, q[1] - 2.2, .3, WHITE, 10); for (const s of [-1, 1]) addStrut(b, [q[0], q[1] - 2.3, q[2]], [q[0] + s * 1.9, cp(u, .82)[1] - .5, q[2]], .11, WHITE); addBox(b, q[0] - 1.2, q[0] + .1, cp(u, .5)[1] - .64, cp(u, .5)[1] - .57, cp(u, .5)[2] - .15, cp(u, .5)[2] + .15, 0xe8ebe6, GLOW, { bottom: true, top: false }); }
  // Doors, blank sign band.
  for (const [x, z] of [[-24, 2.2], [-11, 2.2], [14, 8.6]]) { addBox(b, x - 3.4, x + 3.4, .5, 3.4, z, z + 1.8, 0x6f8791, GLASS); addBox(b, x - 3.7, x + 3.7, 3.4, 3.8, z, z + 2.5, WHITE, 0, { bottom: true }); for (let i = 0; i <= 6; i++) addBox(i % 2 ? d : b, x - 3.4 + i * 1.133 - .05, x - 3.4 + i * 1.133 + .05, .5, 3.4, z + 1.8, z + 1.88, FRAME); addBox(b, x - 3.2, x + 3.2, 3.34, 3.39, z + 1.95, z + 2.2, 0xe8ebe6, GLOW, { bottom: true, top: false }); }
  addBox(b, 5, 23, 12.55, 14.4, 8.9, 9.1, 0x3f5866, 0, { bottom: true });
  // Plinth, terrace, steps and rail.
  addBox(b, X0 - .5, -1, low, .5, 2.2, 15.4, STONE); addBox(b, -1, 30.2, low, .5, 8.4, 15.4, STONE); steps(b, -34, 24, 15.4, .5, 3, 1, 0xb7b3aa, .4, .16); for (let i = 0; i < 27; i++) addBox(d, X0 + i * 2.64, X0 + .04 + i * 2.64, .5, .512, 8.6, 15.4, 0x8c8981);
  { addBox(b, 24.4, 30, 1.42, 1.5, 15.2, 15.28, FRAME); for (let i = 0; i <= 4; i++) addBox(d, 24.4 + i * 1.38, 24.46 + i * 1.38, .5, 1.42, 15.2, 15.28, FRAME); }
  // Lower glazed link along the tracks under a green tinted roof, stair head at its south end.
  { const Z = -15, e = edge([-39.5, Z], [16, Z], 1); e.quad(b, 0, e.len, low, 4, .02, WHITE); curtain(L, e, 0, e.len, 4, 7.6, { step: 2.4, rows: 2, glass: 0x7b949e, frame: FRAME, depth: 0, major: 3 }); b.pushQuad(0, [-39.8, 7.7, Z - .4], [16.3, 7.7, Z - .4], [16.3, 8.8, ZB], [-39.8, 8.8, ZB], 0x6e8a82, [0, 1, -.2]); addBox(b, -39.8, 16.3, 7.55, 7.95, Z - .5, Z - .3, WHITE); for (const [x, k] of [[-39.5, -1], [16, 1]]) b.pushQuad(0, [x, low, Z], [x, 7.7, Z], [x, 8.7, ZB], [x, low, ZB], WHITE, [k, 0, 0]); for (let i = 1; i < 23; i++) d.pushQuad(0, [-39.5 + i * 2.42, 7.78, Z - .4], [-39.4 + i * 2.42, 7.78, Z - .4], [-39.4 + i * 2.42, 8.86, ZB], [-39.5 + i * 2.42, 8.86, ZB], 0x587069, [0, 1, -.2]); addBox(b, 5, 10, 7.6, 10.4, Z - .2, ZB, WHITE); }
  for (const x of [-36, -14, 20]) { addBox(b, x - .08, x + .08, -2, 5, 18.4, 18.56, DARK); addBox(b, x - .7, x + .7, 5, 5.14, 18.3, 18.66, DARK); addBox(b, x - .6, x + .6, 4.94, 5, 18.35, 18.6, 0xe8ebe6, GLOW, { bottom: true, top: false }); }
  turn(L, 54);
}
