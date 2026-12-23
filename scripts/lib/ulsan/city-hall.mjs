// Ulsan City Hall, main building. Outline and 47.5 m from OpenStreetMap (ODbL). Read off an aerial
// view (viewed only): two high blocks on one base, the west one with a white roof round an open
// plant court, the east one glazed with a gridded glass roof, a lower planted gap between them, a low
// south strip, and open concrete frames at the east end and before the entrance. Estimated: which
// parts reach full height, floors, facades, colours, doors, frame heights.
import { slab, walls, edge, tube, ribbon, ringWall, prism, grow, roof, panels, curtain, plant, shade, GLASS, GLOW } from '../r7-a8/blocks.mjs';

const STONE = 0xc6c0b2, STONE2 = 0xa59d90, WHITE = 0xd6d5cf, GL = 0x486a80, GL2 = 0x3f627b, CONC = 0xbcb4a3, GARDEN = 0x6f7a55, RED = 0x8c4a44;
// Outline axes: u runs along the front, v to the south. Taken from the OSM outline.
const U = [.953, -.3016], V = [.3016, .953], at = (u, v) => [U[0] * u + V[0] * v, U[1] * u + V[1] * v];
const box = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], P3 = (u, y, v) => { const [x, z] = at(u, v); return [x, y, z]; };
export const BASE = box(-25.7, 35.6, -13.4, 21.8), WEST = box(-25.7, -1.6, -13.4, 13), EAST = box(9, 35.6, -13.4, 15), H = 47.5, HE = 44.6, P = 12.6;

/** Open concrete frame: columns, beams both ways, thin slats up close. */
function frameGrid({ b, d }, u0, u1, v0, v1, nu, nv, y, tiers = [y]) {
  for (const t of tiers) {
    for (let i = 0; i <= nu; i++) { const u = u0 + (u1 - u0) * i / nu; prism(b, box(u - .3, u + .3, v0 - .3, v1 + .3), t - .9, t, CONC, { under: true }); }
    for (let j = 0; j <= nv; j++) { const v = v0 + (v1 - v0) * j / nv; prism(b, box(u0 - .3, u1 + .3, v - .3, v + .3), t - .86, t + .03, shade(CONC, 1.04), { under: true }); }
  }
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { if (i % nu && j % nv && (i + j) % 2) continue; const u = u0 + (u1 - u0) * i / nu, v = v0 + (v1 - v0) * j / nv; ringWall(b, box(u - .42, u + .42, v - .42, v + .42), -3, y - .86, shade(CONC, .97)); }
}

export function cityHall(L) {
  const { b, d } = L, F0 = .6;
  ringWall(b, grow(BASE, .35), -4, F0, STONE2); slab(b, grow(BASE, .35), F0, 0xaaa69b);
  // Low south strip, three floors, with a planted roof edge.
  const strip = [at(-25.7, 13), at(-1.6, 13), at(9, 13), at(9, 15), at(35.6, 15), at(35.6, 21.8), at(-25.7, 21.8)];
  walls(strip, (e, i) => { if (i < 4) return; curtain(L, e, F0, P, { floors: 3, bay: 4.4, band: 1, pier: .8, out: .4, hex: STONE, glass: GL, lit: .14, fine: 3 }); });
  roof(L, strip, P, { h: 1, cap: WHITE, hex: 0xc6c5bd });
  for (const [u, v, l] of [[-19, 18.6, 8], [-8, 18.6, 8], [16, 19, 9], [28, 19, 9]]) { prism(b, box(u - l / 2, u + l / 2, v - 1.1, v + 1.1), P, P + .7, STONE2, { top: GARDEN }); }
  // West block: stone piers, twelve floors, white flat roof round a sunk court.
  walls(WEST, (e, i) => { const s = i === 2 ? P + .6 : F0, n = i === 2 ? 9 : 12; if (i === 1) { panels(L, e, H - 9, H, { hex: STONE, w: 4, h: 4 }); e.quad(b, 0, e.len, F0, H - 9, 0, GL2, GLASS); return; }
    curtain(L, e, s, H, { floors: n, bay: i % 2 ? 4.4 : 4, band: 1.35, pier: .85, out: .42, hex: STONE, glass: GL, lit: .12, top: 2.4 }); for (const q of [0, e.len - 2.4]) panels(L, e, s, H, { hex: STONE, s0: q, s1: q + 2.4, w: 2.4, h: 3.9, o: .44, foot: false }); });
  { const hole = box(-18.8, -8.4, -5.4, 4.6), inner = grow(WEST, -.5); ringWall(b, WEST, H, H + 1.2, WHITE); ringWall(b, inner.slice().reverse(), H + .6, H + 1.2, WHITE); slab(b, WEST, H + 1.2, WHITE, { holes: [inner] }); slab(b, inner, H + .6, 0xd2d0c8, { holes: [hole] }); slab(b, hole, H - 3.2, 0x8d8b84); walls(hole, e => { e.quad(b, 0, e.len, H - 3.2, H + 1.3, 0, 0xb5b2a9); for (let y = H - 2.8; y < H + .8; y += .4) e.quad(d, 0, e.len, y, y + .12, -.02, 0x8a8880); });
    for (const [u, v, w, l, h] of [[-16.6, -2.6, 3, 3.4, 2.6], [-12.2, -2.8, 3.6, 2.6, 2], [-15.8, 2, 4, 2.6, 2.2], [-10.8, 1.6, 2.4, 3.6, 2.8]]) plant(L, at, u, v, w, l, H - 3.2, h); const [x, z] = at(-3.4, -11); tube(b, [[x, H + .6, z], [x, H + 9, z]], t => .14 - .09 * t, 0xb5b8b8, { sides: 5 });
    for (let k = 1; k < 6; k++) { const u = -25.7 + k * 4; for (const v of [[-12.8, -5.4], [4.6, 12.4]]) ribbon(d, [P3(u, H + .62, v[0]), P3(u, H + .62, v[1])], .05, 0xa3a198, { across: [U[0], 0, U[1]] }); } }
  // East block: blue glass on all sides, floor lines, white end blade, gridded glass roof.
  walls(EAST, (e, i) => { const s = i === 2 ? P + .6 : F0, n = i === 2 ? 8 : 11; curtain(L, e, s, HE, { floors: n, bay: 2.7, band: .42, pier: .14, out: .2, hex: 0xc3cbcd, glass: GL2, lit: .12, fine: 2, top: 1.1 }); if (i === 2) { e.bar(b, 0, 1, s, HE + 2, 0, 1.6, WHITE); e.bar(b, e.len - 1, e.len, s, HE + 2, 0, 1.6, WHITE); e.bar(b, 1, e.len - 1, HE + .6, HE + 2, .9, 1.6, WHITE); } });
  { const top = v => HE + 1.6 - (v + 13.4) * .035, a = grow(EAST, 0); void a; b.pushQuad(GLASS, P3(9, top(-13.4), -13.4), P3(35.6, top(-13.4), -13.4), P3(35.6, top(15), 15), P3(9, top(15), 15), 0x2f4757, [0, 1, 0]); walls(EAST, (e, i) => { const v = [[-13.4, -13.4], [-13.4, 15], [15, 15], [15, -13.4]][i]; b.pushQuad(0, e.p(0, HE), e.p(0, top(v[0]) + .3), e.p(e.len, top(v[1]) + .3), e.p(e.len, HE), WHITE); });
    for (let k = 1; k < 13; k++) { const u = 9 + 26.6 * k / 13; for (const o of [0]) b.pushQuad(0, P3(u - .12, top(-13.4) + .14, -13.4 + o), P3(u + .12, top(-13.4) + .14, -13.4), P3(u + .12, top(15) + .14, 15), P3(u - .12, top(15) + .14, 15), 0x9fb0b6, [0, 1, 0]); } for (let k = 1; k < 13; k++) { const v = -13.4 + 28.4 * k / 13; b.pushQuad(0, P3(9, top(v) + .16, v - .12), P3(35.6, top(v) + .16, v - .12), P3(35.6, top(v) + .16, v + .12), P3(9, top(v) + .16, v + .12), 0x9fb0b6, [0, 1, 0]); } }
  // Gap between the blocks: glazed atrium front, planted terrace, red curved wall.
  { const y = 36; const g = box(-1.6, 9, -11.5, 10), e = edge(g[3], g[2], -1), n = edge(g[0], g[1], 1); for (const [k, q] of [[e, P + .6], [n, F0]]) curtain(L, k, q, y, { floors: 6, bay: 2.65, band: .35, pier: .16, out: .2, hex: 0xc3cbcd, glass: 0x55788d, lit: .25 }); roof(L, g, y, { h: 1, cap: WHITE, hex: GARDEN }); const [cx, cz] = at(3.6, -1); let q = null; for (let i = 0; i <= 10; i++) { const a = -.4 + i * .29, r = [cx + Math.cos(a) * 4.2, cz + Math.sin(a) * 4.2]; if (q) for (const [m, h] of [[0, RED]]) b.pushQuad(m, [q[0], y, q[1]], [q[0], y + 2.6, q[1]], [r[0], y + 2.6, r[1]], [r[0], y, r[1]], h); q = r; } prism(b, box(1, 6, -9.6, -6), y, y + 3, WHITE); }
  // Open frame at the east end over the forecourt side, and the entrance frame.
  frameGrid(L, 36.6, 49.4, -20.6, 21, 3, 8, 13.4, [4.9, 9.2, 13.4].slice(2)); { for (let j = 0; j <= 8; j++) { const v = -20.6 + 41.6 * j / 8; for (const y of [4.6, 9]) ribbon(b, [P3(36.6, y, v), P3(49.4, y, v)], .6, CONC); } for (const u of [36.6, 49.4]) for (const y of [4.6, 9]) ribbon(b, [P3(u, y, -20.6), P3(u, y, 21)], .6, CONC); }
  frameGrid(L, 3, 23, 22.6, 31, 5, 2, 7.6);
  slab(b, box(1.6, 24.4, 21.8, 33), .5, 0xb3aea2); ringWall(b, box(1.6, 24.4, 21.8, 33), -4, .5, STONE2); for (let k = 0; k < 3; k++) prism(b, box(2.4, 23.6, 33 + k * .4, 33.4 + k * .4), -4, .36 - k * .14, 0xb7b3a8);
  { const e = edge(at(-25.7, 21.8), at(35.6, 21.8), -1), s0 = 30, s1 = 47; e.quad(b, s0, s1, F0, 5.2, .42, 0xb0ae9e, GLOW); for (let s = s0; s <= s1 + .01; s += 1.7) e.bar(b, s - .06, s + .06, F0, 5.2, .42, .56, 0x5b6468); for (const y of [3, 5.2]) e.bar(b, s0, s1, y - .07, y + .07, .42, .58, 0x5b6468); for (const s of [36.7, 38.4, 40.1]) for (const k of [-.12, .12]) e.bar(d, s + k - .02, s + k + .02, 1.3, 2.2, .56, .64, WHITE); }
  // Paving joints of the porch.
  for (let u = 3; u < 24; u += 2) ribbon(d, [P3(u, .515, 21.9), P3(u, .515, 33)], .05, 0x8f8b80, { across: [U[0], 0, U[1]] });
}
