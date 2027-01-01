// Geumto elementary school, due to open in March 2027. Block plan read from Sentinel-2 images of September to December 2026 (Copernicus, 10 m
// pixels): a white block round a small court with a long arm to the south-east, a square hall at the west corner and two grey, lower wings.
// Everything else is an estimate: storeys, walls, colours, sports field, levels. No name sign.
import { fin, panels, roofSurface, GLASS } from '../../site.mjs';
import { shopfront, solar, stairs, rail, prism, planter, plant } from '../../facades.mjs';
import { ribbons, punched, roof } from '../west/parts.mjs';

/** u metres along the front to the south-east, v metres towards Geumto-ro. */
export const w = (u, v) => [9201 + .788 * u - .615 * v, 17699 + .615 * u + .788 * v];
const box = (u0, u1, v0, v1) => [w(u0, v0), w(u1, v0), w(u1, v1), w(u0, v1)];
const poly = r => r.map(p => w(...p));
const Y = 79.45, FIELD = 77.65, H = 3.6, FLOORS = 4, TOP = Y + FLOORS * H + .4;
const WHITE = 0xe9e7e1, BRICK = 0xb4886a, GREY = 0x9aa0a3, DARK = 0x54595d, PAVE = 0xb7b1a5, GREEN = 0x6f8450, HUES = [0xd7a546, 0x7ba05b, 0x5f95ad, 0xc9714a];
const MAIN = poly([[-14, -22], [20, -22], [20, 11], [52, 11], [52, 24], [-14, 24]]), COURT = box(-5, 9, -7, 9);
const HALL = box(-47, -20, 27, 53), WEST = box(-48, -32, -20, 27), LINK = box(-32, -14, 0, 9), EAST = box(36, 53, -25, 11);
const YARD = poly([[-52, -23], [56, -27], [56, 29], [-15, 29], [-15, 55], [-52, 55]]), PITCH = box(-11, 57, 34, 60);
export const lot = poly([[-66, -18], [-3, -26], [39, -35], [65, -33], [66, 63], [-65, 63]]);
export const trees = [
  ...[-6, 4, 14, 24, 34, 44, 54].map((u, i) => [...w(u, 61.6), 6 + i % 3]), ...[36, 44, 52].map((v, i) => [...w(60, v), 6 + i % 3]),
  ...[-10, 4, 18, 30].map((u, i) => [...w(u, 27.6), 4.5 + i % 2]), [...w(2, 1), 5.5], [...w(28, -8), 6], [...w(28, 3), 5], [...w(-23, -8), 6], [...w(-23, 17), 5.5],
].map(([x, z, h]) => [+x.toFixed(1), +z.toFixed(1), h]);

export function build(a) {
  const q = (e, s, t, lo, hi, o, hex, bucket = 0, b = a.b) => e.quad(b, s, t, a.up(lo), a.up(hi), o, hex, bucket);
  const foot = (ring, hex = 0x8f8a80) => a.walls(ring, e => q(e, 0, e.len, Y - 4, Y + .4, .02, hex));
  // Classrooms: ribbon windows with one coloured panel a room to the front, brick ends, upright windows at the back.
  a.walls(MAIN, (e, i) => {
    const spec = { y0: Y + .4, floors: FLOORS, h: H };
    if (i === 4 || i === 2) {
      ribbons(a, e, { ...spec, band: 1.25, out: .3, wall: WHITE, bay: 2.9, lit: .12, pier: .4 });
      const n = Math.round(e.len / 8.7), k = e.len / n;
      for (let f = 0; f < FLOORS; f++) for (let c = 0; c < n; c++) { const s = (c + .5) * k + ((f + c) % 3 - 1) * 1.6; q(e, s - .5, s + .5, Y + .4 + f * H + 1.25, Y + .4 + (f + 1) * H, .1, HUES[(f * 3 + c) % 4]); }
    } else if (e.len < 16) { panels(a.L, e, 0, e.len, a.up(Y + .4), a.up(TOP), BRICK, { w: 2.4, h: 1.2, joint: 0x9d7459 }); q(e, e.len / 2 - .8, e.len / 2 + .8, Y + 1.4, TOP - 1, .06, 0x3c5262, GLASS); for (let f = 1; f < FLOORS; f++) q(e, e.len / 2 - .8, e.len / 2 + .8, Y + f * H, Y + f * H + .9, .1, WHITE); }
    else punched(a, e, { ...spec, bay: 3.2, win: .6, tall: .55, wall: BRICK, joint: 0x9d7459, lit: .1 });
  });
  foot(MAIN);
  a.walls(COURT, e => { q(e, 0, e.len, Y, TOP, 0, WHITE); for (let f = 0; f < FLOORS; f++) { q(e, .5, e.len - .5, Y + f * H + 1.3, Y + f * H + 3.2, -.05, 0x40596a, GLASS); for (let s = 3; s < e.len - 1; s += 2.6) q(e, s - .04, s + .04, Y + f * H + 1.3, Y + f * H + 3.2, -.08, 0xc3c8ca, 0, a.d); } });
  a.slab(COURT, Y + .1, GREEN); a.slab(MAIN, TOP, 0xa6a49d, { holes: [COURT] });
  for (const ring of [MAIN, COURT]) a.walls(ring, e => { a.lip(e, TOP, TOP + 1.1, -.35, ring === MAIN ? .15 : 0); fin(a.b, e, 0, e.len, a.up(TOP) - .3, a.up(TOP) + 1.1, -.35, ring === MAIN ? .15 : 0, WHITE); q(e, 0, e.len, TOP, TOP + 1.1, -.35, 0xcfcdc6); });
  a.cap(box(12, 19, -18, -10), TOP, TOP + 3.4);
  prism(a, box(12, 19, -18, -10), TOP, TOP + 3.4, BRICK, { roof: 0x8f918e }); solar(a, w(48, 22.5), w(24, 22.5), TOP, { rows: 3 });
  // Entrance: tall glass under a canopy on two brick piers.
  { const porch = box(1, 13, 24, 28.4);
    a.walls(box(2, 12, 23, 24.55), (e, i) => { if (i === 2) shopfront(a, e, { low: Y - .5, top: Y + 7, bay: 2.5, wall: WHITE, lit: .8 }); });
    a.slab(porch, Y + 5, WHITE); a.slab(porch, Y + 4.6, 0xd8b98c, { down: true }); a.walls(porch, (e, i) => { if (i) q(e, 0, e.len, Y + 4.6, Y + 5, 0, WHITE); });
    for (const u of [1.6, 12.4]) prism(a, box(u - .35, u + .35, 27.2, 28), Y - .5, Y + 4.6, BRICK); }
  // Hall: brick base, pale metal above, a band of high windows, low pitched roof.
  const HT = Y + 11.5;
  a.walls(HALL, (e, i) => {
    panels(a.L, e, 0, e.len, a.up(Y - 4), a.up(Y + 3.4), BRICK, { w: 2.4, h: 1.2, joint: 0x9d7459 }); q(e, 0, e.len, Y + 3.4, HT, .06, 0xdcdedd);
    for (let s = 1.2; s < e.len; s += 1.2) q(e, s, s + .06, Y + 3.4, HT, .09, 0xb9bdbe, 0, a.d);
    q(e, 1.5, e.len - 1.5, Y + 7.8, Y + 9.9, .1, 0x4b6474, GLASS); for (let s = 4.5; s < e.len - 2; s += 3) q(e, s - .12, s + .12, Y + 7.8, Y + 9.9, .14, 0xdcdedd);
    if (i === 1) q(e, e.len / 2 - 2, e.len / 2 + 2, Y, Y + 2.8, .1, 0x44545e, GLASS);
    fin(a.b, e, 0, e.len, a.up(HT) - .4, a.up(HT) + .1, 0, .7, DARK);
  });
  { const g = [w(-47.7, 26.3), w(-19.3, 26.3), w(-19.3, 53.7), w(-47.7, 53.7)].map(a.at), r = [w(-47.7, 40), w(-19.3, 40)].map(a.at), y = a.up(HT) + .1, P = (p, h) => [p[0], y + h, p[1]], R = 0xd3d7d8;
    a.b.pushQuad(0, P(g[0], 0), P(g[1], 0), P(r[1], 2), P(r[0], 2), R, [0, 1, 0]); a.b.pushQuad(0, P(r[0], 2), P(r[1], 2), P(g[2], 0), P(g[3], 0), R, [0, 1, 0]);
    for (const eaves of [[g[1], g[0]], [g[2], g[3]]]) {
      roofSurface(a.b, [...r, ...eaves], y, y + 2, { fall: [2, 13.7] });
    }
    a.b.pushTri(0, P(g[1], 0), P(g[2], 0), P(r[1], 2), 0xdcdedd); a.b.pushTri(0, P(g[3], 0), P(g[0], 0), P(r[0], 2), 0xdcdedd);
    for (let k = 1; k < 18; k++) for (const [s, t] of [[0, 1], [3, 2]]) { const f = k / 18, m = (p, o) => p.map((v, j) => v + (o[j] - v) * f), lo = m(g[s], g[t]), hi = m(r[0], r[1]), d = [(g[1][0] - g[0][0]) / 28 * .1, (g[1][1] - g[0][1]) / 28 * .1]; a.d.pushQuad(0, P(lo, .04), P([lo[0] + d[0], lo[1] + d[1]], .04), P([hi[0] + d[0], hi[1] + d[1]], 2.04), P(hi, 2.04), 0xb4babc, [0, 1, 0]); } }
  // Two storey wings: dining hall to the west, special classrooms and kindergarten to the east.
  const WT = Y + .4 + 2 * 3.9;
  for (const ring of [WEST, EAST]) { a.walls(ring, e => ribbons(a, e, { y0: Y + .4, floors: 2, h: 3.9, band: 1.4, out: .25, wall: [WHITE, GREY], bay: 3, lit: .15 })); foot(ring); roof(a, ring, WT, { hex: GREY, h: 1, floor: 0x93979a }); a.mass(ring, Y - 4, WT + 1, GREY); }
  a.walls(LINK, (e, i) => { if (i % 2 === 0) ribbons(a, e, { y0: Y + .4, floors: 2, h: 3.9, band: .9, out: .1, wall: WHITE, bay: 2.4 }); }); foot(LINK); roof(a, LINK, WT, { hex: WHITE, h: 1 });
  { const [x, z] = a.at(w(-40, -12)); plant(a.L, x, z, a.up(WT), 5, 4, 2.2); }
  // Yard, sports field two metres lower with a track, steps between them.
  a.slab(YARD, Y, PAVE); a.floor(YARD, Y); a.walls(YARD, e => q(e, 0, e.len, Y - 3.5, Y, 0, 0x9f9a8f));
  const oval = (m, n = 7) => { const r = 12.5 - m, o = []; for (const [c, s] of [[44.2, 0], [1.8, Math.PI]]) for (let k = 0; k <= n; k++) { const t = s - Math.PI / 2 + Math.PI * k / n; o.push(w(c + Math.cos(t) * r, 47 + Math.sin(t) * r)); } return o; };
  a.slab(PITCH, FIELD, 0xc2ab84); a.floor(PITCH, FIELD); a.walls(PITCH, e => q(e, 0, e.len, FIELD - 3, FIELD, 0, 0x9f9a8f));
  a.slab(oval(0), FIELD + .04, 0xa9573f); a.slab(oval(3.6), FIELD + .08, 0x5f8a4a);
  a.walls(oval(1.8), e => { const y = a.up(FIELD) + .07; a.d.pushQuad(0, e.p(0, y, 0), e.p(0, y, .1), e.p(e.len, y, .1), e.p(e.len, y, 0), 0xe8e6e0, [0, 1, 0]); });
  for (const [u, s] of [[4, 1], [42, -1]]) { // goals
    for (const v of [44.6, 49.4]) prism(a, box(u - .06, u + .06, v - .06, v + .06), FIELD, FIELD + 2, 0xf0efea);
    prism(a, box(u - .06, u + .06, 44.5, 49.5), FIELD + 2, FIELD + 2.12, 0xf0efea); prism(a, box(u - s * 1.1 - .04, u - s * 1.1 + .04, 44.6, 49.4), FIELD, FIELD + .08, 0xf0efea, { detail: true });
  }
  stairs(a, w(23, 34), w(23, 29), FIELD, Y, 30);
  for (const [u0, u1] of [[-14.8, 7.6], [38.4, 55.8]]) { planter(a, w(u0 + 1, 28), w(u1 - 1, 28), Y, { w: 1.2 }); const p = u => { const [x, z] = a.at(w(u, 28.9)); return [x, a.up(Y), z]; }; rail(a, [p(u0), p(u1)], { gap: 3 }); }
  { const at = w(16.5, 27); for (const d of [-1.5, 0, 1.5]) prism(a, [[at[0] + d - .06, at[1] - .06], [at[0] + d + .06, at[1] - .06], [at[0] + d + .06, at[1] + .06], [at[0] + d - .06, at[1] + .06]], Y, Y + 9, 0xc9cccc); }
  // Low fence along the street.
  for (const [s, t] of [[[-11, 62.4], [20, 62.4]], [[28, 62.4], [57, 62.4]]]) { const p = v => { const c = w(...v), [x, z] = a.at(c); return [x, a.up(a.ground(...c)), z]; }, m = [(s[0] + t[0]) / 2, 62.4]; rail(a, [p(s), p(m), p(t)], { h: 1.3, gap: 2.4 }); }

  a.mass(box(-14, 20, -22, -7), Y - 4, TOP + 1, 0xcbb9a8, { roof: TOP }); a.mass(box(-14, 20, 9, 24), Y - 4, TOP + 1, WHITE, { roof: TOP }); a.mass(box(-14, -5, -7, 9), Y - 4, TOP + 1, WHITE, { roof: TOP }); a.mass(box(9, 20, -7, 9), Y - 4, TOP + 1, WHITE, { roof: TOP });
  a.mass(box(20, 52, 11, 24), Y - 4, TOP + 1, WHITE, { roof: TOP }); a.mass(HALL, Y - 4, HT + 1.6, 0xd3d7d8, { wall: 10, roof: HT + .1 }); a.mass(LINK, Y - 4, WT + 1, WHITE);
  return { h: TOP + 3.4 - Y };
}
