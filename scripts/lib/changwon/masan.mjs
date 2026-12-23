// Masan station: white framed glass front on the plaza side with low wings, and a hall under a bowed metal roof over the tracks behind it.
// Outlines and roof forms follow aerial views; heights, fronts and piers are estimated.
import { addBox, addStrut, edge, walls, slab, surface, GLASS, GLOW } from '../leveled-kit.mjs';
import { panels, fin, parapet, plant, steps, poles, curtain, bands, rect, sheet } from './modern.mjs';
import { column, turn } from './giwa.mjs';

const WHITE = 0xd4d3cd, GREY = 0xa3a9ab, STONE = 0xaea99e, FRAME = 0xbcc3c5, PANE = 0x5e7c8b, BLUE = 0x3f6a8e, WARM = 0xa8a190;

// The three letters of the place name as strokes on a unit square, our own drawing.
const ring = (x, y, r) => Array.from({ length: 10 }, (_, i) => [i, i + 1].flatMap(k => [x + Math.cos(k * Math.PI / 5) * r, y + Math.sin(k * Math.PI / 5) * r]));
const NAME = [
  [[.1, .8, .52, .8], [.52, .8, .52, .28], [.52, .28, .1, .28], [.1, .28, .1, .8], [.78, .98, .78, .02], [.78, .52, .98, .52]],
  [[.32, .94, .08, .46], [.3, .8, .56, .46], [.78, .98, .78, .36], [.78, .7, .98, .7], [.2, .32, .2, .05], [.2, .05, .84, .05]],
  [...ring(.28, .72, .18), [.84, .98, .84, .42], [.54, .82, .84, .82], [.54, .62, .84, .62], [.2, .3, .84, .3], [.84, .3, .84, .02]],
];
function name(b, x, y, z, size) {
  NAME.forEach((g, i) => { for (const [x0, y0, x1, y1] of g) { const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l * .06, uy = (y1 - y0) / l * .06, at = (u, v) => [x + (i * 1.25 + u) * size, y + v * size, z];
    b.pushQuad(GLOW, at(x0 - ux - uy, y0 - uy + ux), at(x1 + ux - uy, y1 + uy + ux), at(x1 + ux + uy, y1 + uy - ux), at(x0 - ux + uy, y0 - uy - ux), 0x2c5c86, [0, 0, 1]); } });
}

export function masan(L) {
  const { b, d } = L, low = -4, y0 = .45, lit = (c, f) => f === 0 ? c % 3 !== 1 : (c * 5 + f * 3) % 7 < 2;
  const W = { y0, floors: 2, h: 4.2, low, bay: 4.4, band: 1.25, wall: WHITE, pier: WHITE, pierW: .55, out: .45, glass: PANE, lit, frame: FRAME }, top = y0 + 8.4;
  // Narrow wings in stepped sections with roof upstands.
  const wing = (x0, x1, z0, z1, floors) => { const t = y0 + floors * 4.2; walls(rect(x0, x1, z0, z1), (e, i) => { if (i % 2 === 0) bands(L, e, { ...W, floors }); else { panels(L, e, 0, e.len, low, t, WHITE, { w: 2.4, h: 1.1 }); for (let f = 0; f < floors; f++) { const y = 1.7 + f * 4.2; e.quad(b, e.len / 2 - 1.6, e.len / 2 + 1.6, y, y + 1.9, .04, PANE, GLASS); fin(d, e, e.len / 2 - .05, e.len / 2 + .05, y, y + 1.9, .04, .1, FRAME); } } }); parapet(b, rect(x0, x1, z0, z1), t, .9, WHITE, 0x8d8878); };
  wing(14.2, 21, 11, 18.4, 2); wing(21, 36.4, 9.4, 18.6, 2); wing(36.4, 48, 9.6, 18.4, 1); wing(48, 60, 9.6, 18.4, 1); wing(60, 84.3, 9, 18, 2); wing(-45.5, -30.8, 9.4, 18, 2); wing(-57.2, -45.5, 9.4, 18.2, 1);
  // Front hall: glass set in a deep white frame, name on the roof edge, a glazed strip in the middle of the roof.
  const X0 = -30.7, X1 = 14.1, B = 16, Z = 29, T = 14.4, e = edge([X1 - 1.2, Z - .9], [X0 + 1.2, Z - .9], 1), back = edge([X0, B], [X1, B], 1);
  e.quad(b, 0, e.len, low, y0, .1, STONE); curtain(L, e, 0, e.len, y0, 11.7, { step: 2.2, rows: 5, depth: 0, glass: 0x6b8c99, frame: FRAME, lit: (i, r) => r < 2 ? i % 4 !== 2 : r === 3 && i % 5 < 2, glow: WARM });
  for (let i = 0; i <= 10; i++) { const s = .2 + (e.len - .4) * i / 10; fin(b, e, s - .16, s + .16, 5, 11.7, 0, .75, WHITE); }
  for (const x of [X0, X1 - 1.2]) addBox(b, x, x + 1.2, low, T, B, Z, WHITE); for (const x of [X0, X1]) { const s = x === X0 ? -1 : 1, f = edge([x, s > 0 ? B : Z], [x, s > 0 ? Z : B], 1); for (let y = 2; y < 14; y += 1.4) f.quad(d, 0, f.len, y, y + .05, .02, 0x9b9c98); }
  addBox(b, X0, X1, 11.7, T, Z - 1.6, Z, WHITE, 0, { bottom: true }); addBox(b, X0 + .01, X1 - .01, 11.95, 12.35, Z - .02, Z + .05, BLUE); panels(L, back, 0, back.len, 8, T, WHITE, { w: 3, h: 1.4 });
  parapet(b, rect(X0 + 1.2, X1 - 1.2, B + .1, Z - 1.6), T - .6, .6, WHITE, 0xc4c3bc, .5); addBox(b, -17.5, .5, T - .6, T - .35, B + 1.6, Z - 2.6, 0x7995a0, GLASS); for (let i = 0; i <= 9; i++) addBox(i % 3 ? d : b, -17.55 + i * 2, -17.45 + i * 2, T - .4, T - .25, B + 1.5, Z - 2.5, FRAME); plant(L, 8, 22, T - .6, 5, 3.4, 1.5);
  addBox(b, -17.3, .7, T, T + .35, Z - 1.3, Z - .5, GREY); name(b, -14.6, T + .5, Z - .8, 3.4); for (const x of [-14.3, -10.9, -7.7, -4.5, -1.7]) { addBox(b, x - .06, x + .06, T + .3, T + 3.8, Z - 1.06, Z - .96, GREY); addStrut(d, [x, T + 3.4, Z - 1], [x, T, Z - 3.2], .05, GREY); } for (const y of [1.2, 3.1]) addBox(b, -14.7, -1.3, T + y, T + y + .1, Z - 1.02, Z - .92, GREY);
  // Entrance canopy with slender posts, terrace and steps.
  addBox(b, X0 + 2, X1 - 2, 4.5, 5, Z - .9, Z + 5.2, WHITE, 0, { bottom: true }); addBox(b, X0 + 1.98, X1 - 1.98, 4.62, 4.86, Z + 5.18, Z + 5.26, BLUE);
  for (let i = 0; i < 7; i++) { const x = X0 + 3.4 + i * 6.33; column(b, x, Z + 4.2, low, 4.5, .2, GREY, 8); if (i < 6) addBox(b, x + 2.7, x + 3.7, 4.43, 4.48, Z + 2, Z + 2.3, WARM, GLOW, { bottom: true, top: false }); }
  for (let i = 0; i <= 8; i++) fin(d, e, 8 + i * 3.2, 8.1 + i * 3.2, y0, 2.9, .02, .14, 0x6d7678);
  addBox(b, X0 + 1, X1 - 1, low, y0, Z - 1, Z + 5.6, STONE); steps(b, X0 + 1, X1 - 1, Z + 5.6, y0, 2, 1, 0xb7b2a7, .4, .15); for (let i = 1; i < 15; i++) addBox(d, X0 + 1 + i * 2.85, X0 + 1.04 + i * 2.85, y0, y0 + .012, Z, Z + 5.6, 0x8f8a80); for (let i = 0; i < 21; i++) addBox(d, X0 + 3 + i * 1.95, X0 + 4.6 + i * 1.95, y0, y0 + .02, Z + 4.6, Z + 4.95, 0xb99c4c);
  // Hall over the tracks: bowed standing seam roof between two lower flat galleries, on piers between the tracks.
  const H0 = -25.6, H1 = 5.8, C0 = -50, C1 = B, y1 = 7.2, E = 14.2, bow = 3.6, arc = u => [H0 - .6 + u * (H1 - H0 + 1.2), E + bow * (1 - (2 * u - 1) ** 2)];
  const roof = (u, v) => [...arc(u), C0 - 1 + v * (C1 - C0 - 1)]; sheet(b, (u, v) => { const [x, y, z] = roof(u, v); return [x, y, z]; }, 14, 1, .4, 0xaab2b4, 0x90979a, WHITE);
  for (let i = 1; i < 44; i++) { const z = C0 - 1 + i * (C1 - C0 - 1) / 44; for (let k = 0; k < 7; k++) { const p = arc(k / 7), q = arc((k + 1) / 7); d.pushQuad(0, [p[0], p[1] + .02, z], [q[0], q[1] + .02, z], [q[0], q[1] + .1, z + .05], [p[0], p[1] + .1, z + .05], 0x8d979a, [0, 1, .3]); } }
  for (const z of [-1, 3, 7]) surface(b, (u, v) => { const p = arc(.05 + .9 * u); return [p[0], p[1] + .12, z - v * .7]; }, 10, 1, 0x6f7a7e); // snow rails and a walkway near the plaza end
  const end = (z, s) => { const g = edge(s < 0 ? [H0, z] : [H1, z], s < 0 ? [H1, z] : [H0, z], 1); bands(L, g, { ...W, y0: y1, floors: 1, h: 5, low: y1, bay: 5.2, band: 1.4, lit: c => c % 3 === 1 }); for (let i = 0; i < 12; i++) { const p = arc(.02 + .96 * i / 12), q = arc(.02 + .96 * (i + 1) / 12); b.pushQuad(0, [p[0], y1 + 5, z], [p[0], p[1] - .3, z], [q[0], q[1] - .3, z], [q[0], y1 + 5, z], WHITE, [0, 0, s]); } }; end(C0, -1);
  for (let i = 0; i < 12; i++) { const p = arc(.02 + .96 * i / 12), q = arc(.02 + .96 * (i + 1) / 12); b.pushQuad(0, [p[0], 8.6, C1 - 2.4], [p[0], p[1] - .3, C1 - 2.4], [q[0], q[1] - .3, C1 - 2.4], [q[0], 8.6, C1 - 2.4], WHITE, [0, 0, 1]); }
  for (const [x, s] of [[H0, -1], [H1, 1]]) { const g = edge([x, s < 0 ? C1 : C0], [x, s < 0 ? C0 : C1], 1); g.quad(b, 0, g.len, y1 - 1, 10.6, 0, WHITE); curtain(L, g, 0, g.len, 11.6, E - .3, { step: 3, rows: 1, depth: 0, frame: FRAME }); g.quad(b, 0, g.len, 10.6, 11.6, .02, GREY); }
  for (const [x0, x1, z0, z1] of [[H1, 15.6, C0, 3.2], [-37.2, H0, -53, 3.6]]) { walls(rect(x0, x1, z0, z1), (g, i) => { if (i === (x0 === H1 ? 3 : 1)) return; g.quad(b, 0, g.len, y1 - 1, y1, 0, GREY); bands(L, g, { ...W, y0: y1, floors: 1, h: 3.6, low: y1, bay: 5.2, band: 1.3, lit: c => c % 3 === 1 }); fin(b, g, 0, g.len, y1 - .3, y1 - .02, 0, .3, GREY); }); parapet(b, rect(x0, x1, z0, z1), y1 + 3.6, .7, WHITE, 0x8f8a7c); }
  slab(b, rect(-37.2, 15.6, C0, 3.2), y1 - 1, 0x8b8e8c, { down: true });
  for (const z of [-45, -28.6, -12.2, 1]) { for (let i = 0; i < 6; i++) { const x = -34 + i * 9.2; addBox(b, x - .45, x + .45, low, y1 - 2, z - .45, z + .45, 0xb6b4ac, 0, { top: false }); } addBox(b, -36.8, 15.2, y1 - 2, y1 - 1, z - .6, z + .6, 0xa9a8a1, 0, { bottom: true }); }
  for (const z of [-45, -28.6, -12.2]) for (const x of [-22, -4.4]) addBox(b, x - 1.5, x + 1.5, y1 - 2.12, y1 - 2.02, z - .15, z + .15, WARM, GLOW, { bottom: true, top: false });
  // Ground floor behind the front hall, with doors to the platforms.
  const k = edge([X0, 4], [X1, 4], 1); panels(L, k, 0, k.len, low, y1 - 1, 0xc6c5be, { w: 3, h: 1.4 }); for (const x of [X0, X1]) { const s = x === X0 ? -1 : 1, f = edge([x, s > 0 ? 4 : B], [x, s > 0 ? B : 4], 1); f.quad(b, 0, f.len, low, 8.6, 0, 0xc6c5be); }
  slab(b, rect(X0, X1, 4, B), 8.6, 0x8d8878); for (let i = 0; i < 8; i++) { const s = 3 + i * 5.4; k.quad(b, s - 1.5, s + 1.5, y0, 3.1, .04, i % 3 ? PANE : WARM, i % 3 ? GLASS : GLOW); fin(d, k, s - .05, s + .05, y0, 3.1, .04, .12, FRAME); fin(b, k, s - 1.8, s + 1.8, 3.1, 3.35, 0, .7, GREY); }
  plant(L, 11, -20, y1 + 3.6, 3, 6, 1.6); plant(L, -32, -34, y1 + 3.6, 3, 5, 1.6); plant(L, 72, 13.5, top, 4, 3, 1.6); plant(L, 28, 14, top, 3, 3, 1.4);
  poles(L, [36, 38.6, 41.2], 30, 10); for (const x of [-42, 30, 58]) { addBox(b, x - .07, x + .07, -1, 5, 27, 27.14, 0x6c7072); addBox(b, x - .6, x + .6, 5, 5.12, 26.9, 27.24, 0x6c7072); addBox(b, x - .5, x + .5, 4.95, 5, 26.95, 27.2, WARM, GLOW, { bottom: true }); }
  turn(L, -49);
}
