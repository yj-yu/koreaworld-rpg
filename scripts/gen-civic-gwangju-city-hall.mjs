// Gwangju Metropolitan City Hall. The 2004 architects' record gives 18 storeys
// over two basements, a 13,177 sq m footprint, 86,526 sq m of floors and walls
// of granite, low-reflection double glazing, aluminium and corrugated sheet.
// The plan follows the mapped outline and the view from above: an 18-storey
// tower at the east end, a white elliptical drum over the podium, a long south
// bar with a roof garden, a slab turned 9 degrees behind it, a west block with an
// open steel-framed court and a white arch over the forecourt.
import { BOTH, GLOW, addBox, addQuad, addPolyFrustum, addStrut, bar, curtainWall, finishModel, jitter, panel, shade, startModel, steps } from './lib/honam-kit.mjs';

const b = startModel(2004, [.62, .56, .42]), id = 'civic-gwangju-city-hall';
const G = 1.5, F1 = 7, P = 24, T = 75.4, TOP = 77.5;        // ground, first floor slab, podium roof, tower roof, crown
const granite = 0xaca8a0, stone = 0x938d83, alu = 0xb4babd, sheet = 0x98a0a4, dark = 0x474e53, glass = 0x4f6975;

const DEM = { x0: -140, z0: -50, s: 20, rows: [[5.76,5.79,5.34,3.05,1.58,0.21,-0.37,-0.21,0.14,0.83,0.8,0.75,0.79,0.87], [6.71,6.86,5.97,3.98,2.48,0.35,-0.2,-0.07,0.97,1.63,1.78,0.88,0.79,0.88], [6.64,7.31,6.83,4.9,3.52,1.79,0.03,-0.16,1.32,1.81,1.76,1.15,0.7,0.76], [6.65,8.05,8.58,7.69,5.37,3.61,0.77,0.5,1.22,1.86,1.62,0.55,1.35,1.55], [6.65,7.96,9.4,9.06,7.58,4.94,3.07,1.62,1.22,1.88,2.74,1.78,1.84,1.86], [6.23,8.06,9.15,9.95,9.1,7.46,4.38,2.1,2.72,3.93,4.52,3.84,3.12,3.18], [5.58,7.49,8.34,8.52,9.25,7.42,4.18,3.65,4.86,5.38,5.79,4.42,3.89,3.76]] };
const ground = (x, z) => {
  const R = DEM.rows, u = Math.min(R[0].length - 1.001, Math.max(0, (x - DEM.x0) / DEM.s)), v = Math.min(R.length - 1.001, Math.max(0, (z - DEM.z0) / DEM.s)), i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j;
  return G + (R[j][i] * (1 - a) + R[j][i + 1] * a) * (1 - c) + (R[j + 1][i] * (1 - a) + R[j + 1][i + 1] * a) * c;
};
// A straight wall between two [x, z] points; it faces +Z when it runs towards +X.
const wall = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / l, ez = (q[1] - p[1]) / l;
  const f = (u, y, d = 0) => [p[0] + ex * u - ez * d, y, p[1] + ez * u + ex * d];
  f.L = l;
  return f;
};
const roof = (pts, y, hex) => addQuad(b, ...pts.map(([x, z]) => [x, y, z]), hex);

// One storey run: glass panes, a sill band and lit rooms.
function storey(f, u0, u1, y0, y1, n, { sill = .9, band = granite, d = 0, lit = .28, sunshade = false } = {}) {
  const w = (u1 - u0) / n;
  bar(b, f, u0, u1, y0, y0 + sill, d, d + .22, band);
  for (let i = 0; i < n; i++) {
    const on = b.rng() < lit, a = u0 + i * w;
    panel(b, f, a, a + w, y0 + sill, y1, d + .02, on ? shade(0x7f9296, .85 + b.rng() * .25) : jitter(b, glass, .13), on ? GLOW : 0);
  }
  if (sunshade) bar(b, f, u0, u1, y1 - .85, y1 - .75, d + .1, d + .75, alu);
}
const posts = (f, u0, u1, y0, y1, n, { w = .14, d0 = 0, d1 = .3, hex = alu } = {}) => {
  for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; bar(b, f, u - w / 2, u + w / 2, y0, y1, d0, d1, hex); }
};
function cladding(f, u0, u1, y0, y1, { w = 1.8, h = 1.4, hex = granite, d = 0 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h));
  panel(b, f, u0, u1, y0, y1, d, shade(hex, .55));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = u0 + (u1 - u0) * i / n, c = y0 + (y1 - y0) * j / m;
    panel(b, f, a + .025, a + (u1 - u0) / n - .025, c + .025, c + (y1 - y0) / m - .025, d + .02, jitter(b, hex, .06));
  }
}

// The slab's own axis, taken from the north edge of the mapped outline.
const O = [-64.2, -10], E = [.9885, -.1517], S = [.1517, .9885], DEEP = 16.7;
const at = (u, w) => [O[0] + E[0] * u + S[0] * w, O[1] + E[1] * u + S[1] * w];

// 1. Tower: 18 storeys at the east end, its long front to the south.
const tw = (u, w) => [45 + u, -9.6 + w], L = 65, TD = 18, FL = (T - G) / 18;
const south = wall(tw(0, TD), tw(L, TD)), north = wall(tw(L, 0), tw(0, 0)), east = wall(tw(L, TD), tw(L, 0)), west = wall(tw(0, 0), tw(0, TD));
const core = 9.6;
cladding(south, 0, core, P - 6, TOP, { w: 2.4, h: 2.2 });
for (let i = 5; i < 18; i++) for (const u of [2.9, 6.9]) panel(b, south, u - .35, u + .35, G + i * FL + 1, G + (i + 1) * FL - .5, .05, dark);
for (let i = 0; i < 18; i++) storey(south, i < 5 ? 47 : core, L, G + i * FL, G + (i + 1) * FL, i < 5 ? 6 : 20, { band: alu, sunshade: i > 4, lit: .3 });
posts(south, core, L, P, T, 20, { w: .07, d1: .1, hex: 0x8d9598 });
posts(south, core, L, P, T, 10, { w: .5, d1: .55, hex: granite });
for (let i = 3; i < 18; i++) storey(north, 0, L, G + i * FL, G + (i + 1) * FL, 18, { sill: 1.35, lit: .24 });
posts(north, 0, L, G + 3 * FL, T, 18, { w: .3, d1: .3, hex: granite });
panel(b, north, 0, L, 0, G + 3 * FL, 0, stone);
// Ends in corrugated aluminium with one tall slot of glass.
for (const [f, y0] of [[east, 0], [west, 14]]) {
  panel(b, f, 0, TD, y0, TOP, 0, shade(sheet, .7));
  for (let i = 0; i < 24; i++) { const u = .35 + i * .75; if (u < 7 || u > 10.6) bar(b, f, u - .2, u + .2, y0, TOP - .2, 0, .14, jitter(b, sheet, .04)); }
  for (let i = y0 ? 4 : 0; i < 18; i++) { panel(b, f, 7.3, 10.7, G + i * FL + .6, G + (i + 1) * FL, .05, i % 4 === 1 ? 0x7f9296 : jitter(b, glass, .15), i % 4 === 1 ? GLOW : 0); bar(b, f, 7.1, 10.9, G + i * FL, G + i * FL + .6, 0, .18, alu); }
}
// Crown: white parapet, helipad at the west end, plant and an open glazed east end.
roof([tw(0, TD), tw(L, TD), tw(L, 0), tw(0, 0)], T + .2, 0xa3a7a7);
for (const f of [south, north, east, west]) { bar(b, f, 0, f.L, T, TOP - .4, -.5, .45, 0xc6caca); const g = wall(f(f.L, 0, -.5).filter((_, i) => i !== 1), f(0, 0, -.5).filter((_, i) => i !== 1)); panel(b, g, 0, f.L, T + .2, TOP - .4, 0, alu); }
{
  const pad = [tw(1.5, TD - 1.2), tw(17.5, TD - 1.2), tw(17.5, 1.2), tw(1.5, 1.2)], y = TOP - .05;
  pad.forEach((p, i) => { const f = wall(p, pad[(i + 1) % 4]); panel(b, f, 0, f.L, T, y, 0, alu); });
  roof(pad, y, 0xb9bdbc);
  const [hx, hz] = tw(9.5, 9), g = (x0, x1, z0, z1) => roof([[hx + x0, hz + z1], [hx + x1, hz + z1], [hx + x1, hz + z0], [hx + x0, hz + z0]], y + .03, 0x666c6e);
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI, c = (i + 1) / 24 * 2 * Math.PI, q = (t, k) => [hx + Math.cos(t) * k, hz + Math.sin(t) * k]; roof([q(c, 5.6), q(a, 5.6), q(a, 6.3), q(c, 6.3)].reverse(), y + .03, 0x666c6e); }
  g(-2.2, -1.4, -2.6, 2.6); g(1.4, 2.2, -2.6, 2.6); g(-1.4, 1.4, -.4, .4);
  const plant = [tw(21, 14.5), tw(41, 14.5), tw(41, 3.5), tw(21, 3.5)];
  plant.forEach((p, i) => { const f = wall(p, plant[(i + 1) % 4]); panel(b, f, 0, f.L, T, TOP, 0, sheet); });
  roof(plant, TOP, shade(sheet, .85));
  roof([tw(44, TD - 1.4), tw(L - 1.4, TD - 1.4), tw(L - 1.4, 1.4), tw(44, 1.4)], T + 1, 0x3f6664);
  for (let i = 0; i <= 5; i++) { const u = 44 + i * (L - 45.4) / 5; bar(b, wall(tw(u, TD - 1.4), tw(u + .3, TD - 1.4)), 0, .3, T + 1, T + 1.3, -TD + 2.8, 0, 0xc6caca); }
}

// 2. Podium part of the same slab, five storeys, and its north face.
const PF = (P - F1) / 4, A = 66, B = 160, M = F1 + 2 * PF;   // full height west of the drum, three storeys east
const lowN = wall(at(A, 0), at(0, 0)), towN = wall(at(B, 0), at(A, 0));
for (const [f, l, n, m] of [[lowN, A, 14, 4], [towN, B - A, 20, 2]]) {
  for (let i = 0; i < m; i++) storey(f, 0, l, F1 + i * PF, F1 + (i + 1) * PF, n, { sill: 1.4, lit: .25 });
  storey(f, 0, l, G, F1, n, { sill: 1.1, band: stone, lit: .2 });
  posts(f, 0, l, G, F1 + m * PF, n, { w: .5, d1: .3, hex: granite });
  bar(b, f, 0, l, 0, G + .3, -.1, .3, stone); bar(b, f, 0, l, F1 + m * PF, F1 + m * PF + 1.1, -.4, .36, granite);
}
{
  const g = wall(at(A, DEEP), at(A, 0)), e = wall(at(B, DEEP), at(B, 0));
  cladding(g, 0, DEEP, M, P + 1.1, { w: 2.4, h: 2.2 }); cladding(e, 0, DEEP, G, M + 1.1, { w: 2.4, h: 2.2 });
  // Folded glass roof over the lower part.
  for (let i = 0; i < 14; i++) {
    const u0 = A + (B - A) * i / 14, u1 = A + (B - A) * (i + 1) / 14, v = (p, y) => [p[0], y, p[1]], up = i % 2;
    addQuad(b, v(at(u0, DEEP), M + (up ? 2.6 : .4)), v(at(u1, DEEP), M + (up ? .4 : 2.6)), v(at(u1, 0), M + .4), v(at(u0, 0), M + .4), jitter(b, up ? 0x7f8d93 : 0xa2abae, .05));
  }
}
const lowS = wall(at(0, DEEP), at(29, DEEP));
for (let i = 0; i < 4; i++) storey(lowS, 0, 29, F1 + i * PF, F1 + (i + 1) * PF, 9, { sill: 1.4, lit: .25 });
storey(lowS, 0, 29, G, F1, 9, { sill: 1.1, band: stone, lit: .2 });
posts(lowS, 0, 29, G, P, 9, { w: .07, d1: .1, hex: 0x8d9598 });
posts(lowS, 0, 29, G, P, 5, { w: .9, d1: .34, hex: granite });
bar(b, lowS, 0, 29, P, P + 1.1, -.4, .36, granite); bar(b, lowS, 0, 29, 0, G + .3, -.1, .3, stone);

// 3. South bar with the main front.
const SX0 = -37.6, SX1 = 91.6, SZ = 28.2, front = wall([SX0, SZ], [SX1, SZ]), W = SX1 - SX0;
const D0 = 44, D1 = 72;                                    // the opening of the entrance hall
for (const [u0, u1, n] of [[0, D0, 16], [D1, W, 21]]) {
  for (let i = 0; i < 4; i++) storey(front, u0, u1, F1 + i * PF, F1 + (i + 1) * PF, n, { sill: 1.1, lit: .3, sunshade: i < 3 });
  posts(front, u0, u1, F1, P, n, { w: .07, d1: .1, hex: 0x8d9598 });
  curtainWall(b, front, u0, u1, G + .3, F1, { cols: Math.round(n * .8), rows: 2, glass: 0x546d78, frame: 0x7f878b, lit: .35, d: -1.6, bar: .08 });
  addQuad(b, front(u0, F1 - .02, -1.6), front(u1, F1 - .02, -1.6), front(u1, F1 - .02, .22), front(u0, F1 - .02, .22), shade(alu, .8));
  addQuad(b, front(u0, G + .3, .2), front(u1, G + .3, .2), front(u1, G + .3, -1.6), front(u0, G + .3, -1.6), stone);
  bar(b, front, u0, u1, 0, G + .3, -.2, .2, stone);
  posts(front, u0, u1, G + .3, P, Math.round((u1 - u0) / 7.3), { w: .8, d0: -.6, d1: .5, hex: granite });
}
bar(b, front, 0, W, P, P + 1.2, -.5, .6, granite);
// Tall glazed hall in the opening.
curtainWall(b, front, D0, D1, G + .3, P, { cols: 14, rows: 9, glass: 0x5b7680, frame: 0x8d9598, lit: .3, d: -2.4, bar: .09, depth: .2 });
for (const u of [D0, D1]) { cladding(wall(...(u === D0 ? [[SX0 + u, SZ + .5], [SX0 + u, SZ - 2.4]] : [[SX0 + u, SZ - 2.4], [SX0 + u, SZ + .5]])), 0, 2.9, G, P, { w: 1.45, h: 1.9 }); }
for (let i = 1; i < 4; i++) { const u = D0 + (D1 - D0) * i / 4; addPolyFrustum(b, { cx: SX0 + u, cz: SZ - .5, y0: G, y1: P, r0: .55, r1: .55, sides: 12, hex: granite }); }
const GD = G + 1.7;                                        // the forecourt lies higher at the entrance
const c = (D0 + D1) / 2;
bar(b, front, D0 + 3, D1 - 3, F1 + .8, F1 + 1.3, -2.3, 5.4, alu);
addQuad(b, front(D0 + 4, F1 + .82, -1.6), front(D1 - 4, F1 + .82, -1.6), front(D1 - 4, F1 + .82, 4.8), front(D0 + 4, F1 + .82, 4.8), 0xe9ddbf, GLOW);
for (const s of BOTH) { bar(b, front, c + s * 9 - .25, c + s * 9 + .25, G, F1 + .8, 4.2, 4.7, alu); addStrut(b, front(c + s * 10.4, F1 + 1.3, 5), front(c + s * 10.4, F1 + 7.4, -2.2), .05, alu); }
for (let i = -3; i < 3; i++) {
  const u = c + i * 2;
  panel(b, front, u + .08, u + 1.92, GD + .35, GD + 3.1, -2.14, i === -1 || i === 0 ? 0xa8a48c : 0x647c85, i === -1 || i === 0 ? GLOW : 0);
  bar(b, front, u - .07, u + .07, GD + .3, GD + 3.2, -2.2, -2, dark);
  bar(b, front, u + .7, u + 1.3, GD + 1.3, GD + 1.37, -2.14, -2.08, alu);
}
bar(b, front, c - 6.1, c + 6.1, GD + 3.1, GD + 3.4, -2.2, -1.95, dark);
steps(b, { u: SX0 + c, w: 27.4, edge: SZ + .6, y0: GD, y1: GD + .3, n: 1, base: 0, tread: .4, cheek: false, hex: stone });
addBox(b, SX0 + D0, SX0 + D1, 0, GD + .3, SZ - 2.6, SZ + .6, stone);
// Bar ends and its inner face over the hall roof.
const barE = wall([SX1, SZ], [SX1, 8.4]), barW = wall([SX0, 8.4], [SX0, SZ]);
for (const f of [barE, barW]) { cladding(f, 0, f.L, G, P + 1.2, { w: 2.4, h: 1.9 }); for (let i = 0; i < 5; i++) panel(b, f, 7, 12.6, G + 1.3 + i * 4.3, G + 3.9 + i * 4.3, .05, i === 2 ? 0x7f9296 : glass, i === 2 ? GLOW : 0); bar(b, f, 0, f.L, 0, G, -.1, .1, stone); }
const barN = wall([SX1, 8.4], [SX0, 8.4]);
bar(b, barN, 0, W, 17, P + 1.2, -.3, .1, granite);
// Roof garden with paths and stair heads, and the white metal strip of the front.
roof([[SX0, SZ], [SX1, SZ], [SX1, 22.4], [SX0, 22.4]], P + 1.2, 0xc3c6c5);
{ const g = wall([SX1, 22.4], [SX0, 22.4]); panel(b, g, 0, W, P + .3, P + 1.2, 0, alu); }
for (let i = 0; i < 18; i++) { const x0 = SX0 + W * i / 18, x1 = SX0 + W * (i + 1) / 18; for (const [z0, z1] of [[8.4, 14], [15.4, 22.4]]) roof([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], P + .3, jitter(b, 0x746653, .09)); }
roof([[SX0, 15.4], [SX1, 15.4], [SX1, 14], [SX0, 14]], P + .3, 0x9a968c);
for (const [x, z, w, d, h] of [[-32, 13, 4, 7, 3], [45, 12.6, 4.4, 8, 3.2], [82, 12, 6, 5, 2.6]]) addBox(b, x - w / 2, x + w / 2, P + .3, P + .3 + h, z - d / 2, z + d / 2, 0xc3c6c5);
roof([at(0, DEEP), at(A, DEEP), at(A, 0), at(0, 0)], P + .3, 0x7f7d77);

// 4. Podium between the bars under a grey metal roof, and the elliptical drum.
const inner = x => O[1] + S[1] * DEEP + (x - O[0] - S[0] * DEEP) * E[1] / E[0];
for (let i = 0; i < 20; i++) {
  const x0 = SX0 + (45 - SX0) * i / 20, x1 = SX0 + (45 - SX0) * (i + 1) / 20;
  addQuad(b, [x0, P + .2, 8.4], [x1, P + .2, 8.4], [x1, P + .2, inner(x1)], [x0, P + .2, inner(x0)], jitter(b, 0x8e979c, .03));
}
{ const g = wall([45, 8.4], [45, inner(45)]); panel(b, g, 0, g.L, M, P + .2, 0, alu); const w = wall([SX0, inner(SX0)], [SX0, 8.4]); curtainWall(b, w, 0, w.L, 13, P, { cols: 2, rows: 3, glass: 0x5b7680, frame: 0x8d9598, lit: .3 }); }
{
  const n = 36, DT = 43, cx = 3, cz = -4, t = -.32, at2 = (i, k = 0) => { const a = i / n * 2 * Math.PI, u = Math.cos(a) * (22.5 + k), v = Math.sin(a) * (17.5 + k); return [cx + u * Math.cos(t) - v * Math.sin(t), cz + u * Math.sin(t) + v * Math.cos(t)]; };
  for (let i = 0; i < n; i++) {
    const f = wall(at2(i + 1), at2(i)), q = [at2(i, -1), at2(i + 1, -1)];
    panel(b, f, 0, f.L, M, P + 3.4, 0, i % 5 === 2 ? 0x7f9296 : jitter(b, glass, .12), i % 5 === 2 ? GLOW : 0);
    for (let k = 0; k < 4; k++) { const h = (DT - P - 3.4) / 4; panel(b, f, .03, f.L - .03, P + 3.4 + k * h + .03, P + 3.4 + (k + 1) * h - .03, .08, jitter(b, 0xc9cccb, .025)); }
    panel(b, f, 0, f.L, P + 3.4, DT, .02, 0x8d9293);
    bar(b, f, 0, f.L, P + 3.1, P + 3.5, 0, .4, alu);
    const A1 = at2(i, .12), B1 = at2(i + 1, .12);
    addQuad(b, [B1[0], DT, B1[1]], [A1[0], DT, A1[1]], [q[0][0], DT, q[0][1]], [q[1][0], DT, q[1][1]], 0xd2d4d2);
    addQuad(b, [q[0][0], DT - 2.4, q[0][1]], [q[1][0], DT - 2.4, q[1][1]], [q[1][0], DT, q[1][1]], [q[0][0], DT, q[0][1]], 0xb5b9b9);
    addQuad(b, [q[1][0], DT - 2.4, q[1][1]], [q[0][0], DT - 2.4, q[0][1]], [cx, DT - 2.2, cz], [cx, DT - 2.2, cz], jitter(b, 0xa9adad, .02));
  }
  for (const [x, z, w, d, h, hex] of [[9, -5, 11, 5, 2, 0xa89a80], [7, -9, 12, 1.2, 2.6, 0x6d7374]]) addBox(b, x - w / 2, x + w / 2, DT - 2.3, DT - 2.3 + h, z - d / 2, z + d / 2, hex);
}
// Low link to the west block and the white canopy in front of it.
addBox(b, -64.2, SX0, 0, 13, 5, 17.6, granite); roof([[-64.2, 17.6], [SX0, 17.6], [SX0, 5], [-64.2, 5]], 13.02, 0x746653);
{ const f = wall([-64.2, 17.6], [SX0, 17.6]); curtainWall(b, f, .4, f.L - .4, 6, 12.4, { cols: 9, rows: 2, glass: 0x546d78, frame: 0x8d9598, lit: .4, d: .05 }); }
addBox(b, -61, -38.4, 12.6, 13.2, 17.6, 39, 0xc6caca, 0, { bottom: true });
for (const x of [-59, -49.7, -40.4]) for (const z of [24, 37.4]) addBox(b, x - .3, x + .3, 0, 12.6, z - .3, z + .3, alu);
for (let i = 1; i < 4; i++) addBox(b, -61, -38.4, 13.2, 13.35, 17.6 + i * 5.3, 17.9 + i * 5.3, 0x9aa1a3);

// 5. West block: five storeys of granite with a deep glazed bay and the top
// light of a large chamber.
const wb = [[-115.3, 35.4], [-64.2, 35.4], [-64.2, -15.2], [-115.3, -15.2]];
wb.forEach((p, i) => {
  const f = wall(p, wb[(i + 1) % 4]), l = f.L;
  bar(b, f, 0, l, 0, G + .5, -.1, .16, stone); bar(b, f, 0, l, P, P + 1.4, -.5, .3, granite);
  if (i === 0) {
    const g0 = 5, g1 = l - 17;
    cladding(f, 0, g0, G + .5, P, { w: 2.5, h: 1.9 }); cladding(f, g1, l, G + .5, P, { w: 2.15, h: 1.9 });
    curtainWall(b, f, g0, g1, G + .5, P - 1.6, { cols: 14, rows: 8, glass: 0x546d78, frame: 0x8d9598, lit: .32, d: -1.8, bar: .09, depth: .2 });
    bar(b, f, g0, g1, P - 1.6, P, -1.8, .1, granite);
    addQuad(b, f(g0, G + .5, .1), f(g1, G + .5, .1), f(g1, G + .5, -1.8), f(g0, G + .5, -1.8), stone);
    for (let k = 0; k <= 14; k++) { const u = g0 + k * (g1 - g0) / 14; bar(b, f, u - .09, u + .09, F1, P - 1.6, -1.8, -.2, alu); }
    bar(b, f, g0, g1, F1 - .5, F1, -1.8, .7, alu);
    for (const u of [g0, g1]) bar(b, f, u - .2, u + .2, G + .5, P - 1.6, -1.8, .12, granite);
    for (const u of [g1 + 3, g1 + 7, g1 + 13]) for (let j = 0; j < 4; j++) panel(b, f, u - .5, u + .5, F1 + j * PF + .9, F1 + j * PF + 3.3, .05, j === 1 ? 0x7f9296 : glass, j === 1 ? GLOW : 0);
  } else {
    for (let j = 0; j < 4; j++) storey(f, 0, l, F1 + j * PF, F1 + (j + 1) * PF, 12, { sill: 1.7, lit: .22 });
    storey(f, 0, l, G + .5, F1, 12, { sill: 1.3, band: stone, lit: .2 }); posts(f, 0, l, G + .5, P, 12, { w: 1.5, d1: .3, hex: granite });
  }
});
// Blue-grey roof round an open court with steel frames across it.
{
  const X0 = -112.6, X1 = -86.4, Z0 = -3, Z1 = 32.6, Y = P + .5, low = 12, hex = 0x8b96a0, white = 0xc6caca;
  const plate = (x0, x1, z0, z1, y = Y, c = hex) => roof([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], y, c);
  plate(-115.3, -64.2, -15.2, Z0); plate(-115.3, X0, Z0, 35.4); plate(X1, -64.2, Z0, 35.4); plate(X0, X1, Z1, 35.4);
  plate(X0, X1, Z0, Z1, low, 0x746653);
  for (const [p, q] of [[[X0, Z0], [X1, Z0]], [[X1, Z0], [X1, Z1]], [[X1, Z1], [X0, Z1]], [[X0, Z1], [X0, Z0]]]) { const f = wall(p, q), n = Math.round(f.L / 3.2); curtainWall(b, f, 0, f.L, low, Y, { cols: n, rows: 3, glass: 0x546d78, frame: 0x8d9598, lit: .3, bar: .1, depth: .1 }); }
  for (let i = 0; i <= 3; i++) { const z = Z0 + (Z1 - Z0) * i / 3; addBox(b, X0, X1, Y + 1, Y + 1.8, z - .35, z + .35, white, 0, { bottom: true }); }
  for (const x of [X0, (X0 + X1) / 2, X1]) addBox(b, x - .35, x + .35, Y + 1, Y + 1.8, Z0, Z1, white, 0, { bottom: true });
  for (let k = 0; k < 2; k++) for (const s of BOTH) { const x0 = X0 + k * 13.1, x1 = x0 + 13.1, z0 = Z1 - 11.87; addStrut(b, [x0, Y + 1.4, s > 0 ? z0 : Z1], [x1, Y + 1.4, s > 0 ? Z1 : z0], .18, white); }
  addBox(b, -84, -64.8, Y, Y + 2.4, 22, 34.6, 0xa2abb1);
  for (let i = 0; i < 10; i++) addBox(b, -83, -80.6, Y, Y + 1.1, -9 + i * 2.6, -7.2 + i * 2.6, 0x9aa1a3);
  for (const x of [-108, -99]) addBox(b, x - 2, x + 2, Y, Y + 1.6, -12, -7, sheet);
}

// White arch over the forecourt.
{
  const n = 26, p = t => [42.5 + 25 * t, 48.6 - 5 * (1 - t * t), 12.2 * (1 - Math.abs(t) ** 2.2)], y0 = ground(17.5, 48) - .8, y1 = ground(67.5, 48) - .8;
  for (let i = 0; i < n; i++) {
    const a = p(-1 + 2 * i / n), c = p(-1 + 2 * (i + 1) / n), B = (v, s, h) => [v[0], (y0 + y1) / 2 + v[2] + (h ? 1.3 : 0), v[1] + s * .8], hex = 0xcfd2d0;
    addQuad(b, B(a, 1, 0), B(c, 1, 0), B(c, 1, 1), B(a, 1, 1), hex); addQuad(b, B(c, -1, 0), B(a, -1, 0), B(a, -1, 1), B(c, -1, 1), hex);
    addQuad(b, B(a, 1, 1), B(c, 1, 1), B(c, -1, 1), B(a, -1, 1), hex); addQuad(b, B(a, -1, 0), B(c, -1, 0), B(c, 1, 0), B(a, 1, 0), shade(hex, .8));
  }
}
// Forecourt paving over the ground, lamps.
for (let i = 0; i < 26; i++) for (let j = 0; j < 2; j++) {
  const x0 = -36 + i * 5, x1 = x0 + 4.95, z0 = 29 + j * 6, z1 = z0 + 5.95, y = (x, z) => ground(x, z) + .1;
  addQuad(b, [x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0], [x0, y(x0, z0), z0], jitter(b, 0x96918a, .07));
}
for (let i = 0; i < 7; i++) { const x = -28 + i * 19, z = 42, y = ground(x, z); addBox(b, x - .09, x + .09, y - .5, y + 4, z - .09, z + .09, dark); addBox(b, x - .12, x + .12, y + 3, y + 3.9, z + .1, z + .14, 0xefe4c8, GLOW); }
await finishModel(b, id, { quantum: .004, fine: 1 });
