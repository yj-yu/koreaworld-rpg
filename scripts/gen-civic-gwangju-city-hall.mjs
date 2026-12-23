// Gwangju Metropolitan City Hall. The 2004 architects' record gives 18 storeys
// over two basements, a 13,177 sq m footprint, 86,526 sq m of floors and walls
// of granite, low-reflection double glazing, aluminium and corrugated sheet,
// spread sideways instead of piled up. The plan follows the mapped outline:
// a long slab turned 9 degrees, a south bar, a glazed hall between them and a
// west block. Which parts rise above the fifth floor is estimated.
import { BOTH, GLOW, addBox, addQuad, addPolyFrustum, addStrut, bar, curtainWall, finishModel, jitter, panel, paving, shade, startModel, steps } from './lib/honam-kit.mjs';
import { addZelkovaTree } from './lib/heritage-park-kit.mjs';

const b = startModel(2004, [.62, .56, .42]), id = 'civic-gwangju-city-hall';
const G = 1.5, F1 = 7, P = 24, T = 75.4, TOP = 77.5;        // ground, first floor slab, podium roof, tower roof, crown
const granite = 0xaca8a0, stone = 0x938d83, alu = 0xb4babd, sheet = 0x98a0a4, dark = 0x474e53, glass = 0x4f6975;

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

// 1. Tower: 18 storeys at the free east part of the slab.
const A = 58, B = 163.5, L = B - A, FL = (T - P) / 13;
const south = wall(at(A, DEEP), at(B, DEEP)), north = wall(at(B, 0), at(A, 0)), east = wall(at(B, DEEP), at(B, 0)), west = wall(at(A, 0), at(A, DEEP));
const core = 13;
cladding(south, 0, core, P - 6, TOP, { w: 2.6, h: 1.98 });
for (let i = 0; i < 13; i++) for (const u of [3.9, 9.1]) panel(b, south, u - .35, u + .35, P + i * FL + 1, P + (i + 1) * FL - .5, .05, dark);
for (let i = 0; i < 13; i++) storey(south, core, L, P + i * FL, P + (i + 1) * FL, 36, { band: alu, sunshade: true, lit: .3 });
posts(south, core, L, P, T, 36, { w: .07, d1: .1, hex: 0x8d9598 });
posts(south, core, L, P, T, 12, { w: .5, d1: .55, hex: granite });
for (let i = 0; i < 13; i++) storey(north, 0, L, P + i * FL, P + (i + 1) * FL, 30, { sill: 1.35, lit: .24 });
posts(north, 0, L, P, T, 30, { w: .07, d1: .1, hex: 0x8d9598 });
posts(north, 0, L, P, T, 15, { w: .9, d1: .34, hex: granite });
// Ends in corrugated aluminium with one tall slot of glass.
for (const [f, s] of [[east, 1], [west, -1]]) {
  panel(b, f, 0, DEEP, s > 0 ? G : P, TOP, 0, shade(sheet, .7));
  for (let i = 0; i < 28; i++) { const u = .3 + i * .59; if (u < 6.6 || u > 9.6) bar(b, f, u - .16, u + .16, s > 0 ? F1 : P, TOP - .2, 0, .14, jitter(b, sheet, .04)); }
  for (let i = 0; i < 13; i++) { panel(b, f, 6.9, 9.7, P + i * FL + .7, P + (i + 1) * FL - .1, .05, i % 4 === 1 ? 0x7f9296 : jitter(b, glass, .15), i % 4 === 1 ? GLOW : 0); bar(b, f, 6.7, 9.9, P + i * FL - .1, P + i * FL + .5, 0, .18, alu); }
}
// Crown: an open aluminium frame round the plant floor.
roof([at(A, DEEP), at(B, DEEP), at(B, 0), at(A, 0)], T + .2, 0x85837c);
for (const [f, l] of [[south, L], [north, L]]) {
  bar(b, f, l === L && f === south ? core : 0, l, T, T + .7, -.4, .4, alu);
  bar(b, f, f === south ? core : 0, l, TOP - .5, TOP, -.5, .6, alu);
  posts(f, f === south ? core : 0, l, T + .7, TOP - .5, 24, { w: .16, d0: -.2, d1: .2 });
}
const plant = [at(A + 20, 4), at(A + 78, 4), at(A + 78, 13), at(A + 20, 13)];
plant.forEach((p, i) => { const f = wall(plant[(i + 1) % 4], p); panel(b, f, 0, f.L, T, TOP - .4, 0, sheet); });
roof([plant[3], plant[2], plant[1], plant[0]], TOP - .4, shade(sheet, .8));

// 2. Podium part of the same slab, five storeys, and its north face.
const PF = (P - F1) / 4;
const lowN = wall(at(A, 0), at(0, 0)), towN = wall(at(B, 0), at(A, 0)), towS = wall(at(A, DEEP), at(B, DEEP));
for (const [f, l, n] of [[lowN, A, 16], [towN, L, 28]]) {
  for (let i = 0; i < 4; i++) storey(f, 0, l, F1 + i * PF, F1 + (i + 1) * PF, n, { sill: 1.4, lit: .25 });
  storey(f, 0, l, G, F1, n, { sill: 1.1, band: stone, lit: .2 });
  posts(f, 0, l, G, P, n, { w: .07, d1: .1, hex: 0x8d9598 });
  posts(f, 0, l, G, P, Math.round(n / 2), { w: .9, d1: .34, hex: granite });
  bar(b, f, 0, l, 0, G + .3, -.1, .3, stone);
}
const lowS = wall(at(0, DEEP), at(29, DEEP));
for (let i = 0; i < 4; i++) storey(lowS, 0, 29, F1 + i * PF, F1 + (i + 1) * PF, 9, { sill: 1.4, lit: .25 });
storey(lowS, 0, 29, G, F1, 9, { sill: 1.1, band: stone, lit: .2 });
posts(lowS, 0, 29, G, P, 9, { w: .07, d1: .1, hex: 0x8d9598 });
posts(lowS, 0, 29, G, P, 5, { w: .9, d1: .34, hex: granite });
bar(b, lowS, 0, 29, P, P + 1.1, -.4, .36, granite); bar(b, lowS, 0, 29, 0, G + .3, -.1, .3, stone);
panel(b, towS, 0, L, 0, P, 0, dark);
for (let i = 0; i < 2; i++) storey(towS, 46, L, 11.3 + i * 6, 17 + i * 6, 14, { band: alu });
bar(b, lowN, 0, A, P, P + 1.1, -.4, .36, granite);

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
const c = (D0 + D1) / 2;
bar(b, front, D0 + 3, D1 - 3, F1 - .9, F1 - .4, -2.3, 5.4, alu);
addQuad(b, front(D0 + 4, F1 - .92, -1.6), front(D1 - 4, F1 - .92, -1.6), front(D1 - 4, F1 - .92, 4.8), front(D0 + 4, F1 - .92, 4.8), 0xe9ddbf, GLOW);
for (const s of BOTH) { bar(b, front, c + s * 9 - .25, c + s * 9 + .25, G, F1 - .9, 4.2, 4.7, alu); addStrut(b, front(c + s * 10.4, F1 - .4, 5), front(c + s * 10.4, F1 + 6, -2.2), .05, alu); }
for (let i = -3; i < 3; i++) {
  const u = c + i * 2;
  panel(b, front, u + .08, u + 1.92, G + .35, G + 3.1, -2.14, i === -1 || i === 0 ? 0xa8a48c : 0x647c85, i === -1 || i === 0 ? GLOW : 0);
  bar(b, front, u - .07, u + .07, G + .3, G + 3.2, -2.2, -2, dark);
  bar(b, front, u + .7, u + 1.3, G + 1.3, G + 1.37, -2.14, -2.08, alu);
}
bar(b, front, c - 6.1, c + 6.1, G + 3.1, G + 3.4, -2.2, -1.95, dark);
steps(b, { u: SX0 + c, w: 27.4, edge: SZ + .6, y0: G, y1: G + .3, n: 1, base: 0, tread: .4, cheek: false, hex: stone });
addBox(b, SX0 + D0, SX0 + D1, 0, G + .3, SZ - 2.6, SZ + .6, stone);
paving(b, SX0 + D0 - 14, SX0 + D1 + 14, SZ + .7, SZ + 13.5, G + .03, { size: 1.75, hex: 0x96918a });
// Bar ends and its inner face over the hall roof.
const barE = wall([SX1, SZ], [SX1, 8.4]), barW = wall([SX0, 8.4], [SX0, SZ]);
for (const f of [barE, barW]) { cladding(f, 0, f.L, G, P + 1.2, { w: 2.4, h: 1.9 }); for (let i = 0; i < 5; i++) panel(b, f, 7, 12.6, G + 1.3 + i * 4.3, G + 3.9 + i * 4.3, .05, i === 2 ? 0x7f9296 : glass, i === 2 ? GLOW : 0); bar(b, f, 0, f.L, 0, G, -.1, .1, stone); }
const barN = wall([SX1, 8.4], [SX0, 8.4]);
bar(b, barN, 0, W, 17, P + 1.2, -.3, .1, granite);
roof([[SX0, SZ], [SX1, SZ], [SX1, 8.4], [SX0, 8.4]], P + .3, 0x7f7d77);
roof([at(0, DEEP), at(A, DEEP), at(A, 0), at(0, 0)], P + .3, 0x7f7d77);

// 4. Glazed roof of the hall between the two bars, and its low east wing.
const HX1 = 65.5, HY = 19.6, inner = x => O[1] + S[1] * DEEP + (x - O[0] - S[0] * DEEP) * E[1] / E[0];
for (let i = 0; i < 26; i++) {
  const x0 = SX0 + (HX1 - SX0) * i / 26, x1 = SX0 + (HX1 - SX0) * (i + 1) / 26;
  addQuad(b, [x0, HY, 8.4], [x1, HY, 8.4], [x1, HY + 2.2, inner(x1)], [x0, HY + 2.2, inner(x0)], jitter(b, 0x6b838b, .1), i % 3 === 1 ? GLOW : 0);
  addStrut(b, [x0, HY + .1, 8.4], [x0, HY + 2.3, inner(x0)], .1, alu);
}
const wing = [[HX1, 8.2], [109.4, 8.2], [109.4, -9.2], [HX1, -9.6]];
wing.slice(0, 3).forEach((p, i) => {
  const f = wall(p, wing[i + 1]), n = Math.round(f.L / 3.4);
  if (i === 1) { for (let j = 0; j < 2; j++) storey(f, 0, f.L, G + j * 4.3, G + (j + 1) * 4.3, n, { sill: j ? .9 : .5, band: granite }); posts(f, 0, f.L, G, 10.1, n, { w: .3 }); }
  else { cladding(f, 0, f.L, G, 10.1, { w: 2.9, h: 2.15, hex: sheet }); for (let k = 1; k < n - 1; k += 2) panel(b, f, k * 3.4, k * 3.4 + 2.4, 6.6, 9, .05, glass); }
  bar(b, f, 0, f.L, 10.1, 11, -.3, .3, alu); bar(b, f, 0, f.L, 0, G, -.1, .12, stone);
});
roof(wing, 10.6, 0x7f7d77);
const hallE = wall([HX1, 8.4], [HX1, inner(HX1)]);
curtainWall(b, hallE, 0, hallE.L, 10.6, HY + .4, { cols: 7, rows: 4, glass: 0x5b7680, frame: 0x8d9598, lit: .3 });
const hallW = wall([SX0, inner(SX0)], [SX0, 8.4]);
curtainWall(b, hallW, 0, hallW.L, G, HY, { cols: 2, rows: 5, glass: 0x5b7680, frame: 0x8d9598, lit: .3 });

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
roof(wb, P + .5, 0x7f7d77);
addPolyFrustum(b, { cx: -90, cz: 8, y0: P + .4, y1: P + 4, r0: 13, r1: 13, sides: 28, hex: sheet, capTop: false });
addPolyFrustum(b, { cx: -90, cz: 8, y0: P + 4, y1: P + 4.5, r0: 13.5, r1: 13.5, sides: 28, hex: alu, capTop: false });
addPolyFrustum(b, { cx: -90, cz: 8, y0: P + 4.5, y1: P + 6.6, r0: 13.5, r1: 3.4, sides: 28, hex: shade(alu, .9) });
addPolyFrustum(b, { cx: -90, cz: 8, y0: P + 6.6, y1: P + 7.6, r0: 3, r1: 3, sides: 14, hex: 0x8fa0a3, bucket: GLOW });

// Roof plant, lamps and forecourt trees.
for (const [x, z, w, d, h] of [[-20, 18, 9, 6, 2.4], [8, 20, 5, 5, 1.8], [66, 18, 10, 6, 2.2], [-30, -5, 8, 4, 2], [-105, -8, 6, 4, 2]]) { addBox(b, x - w / 2, x + w / 2, P + .3, P + .3 + h, z - d / 2, z + d / 2, sheet); addBox(b, x - w / 2 + .4, x + w / 2 - .4, P + .3 + h, P + .5 + h, z - d / 2 + .4, z + d / 2 - .4, dark); }
for (const s of BOTH) for (let i = 0; i < 3; i++) {
  const x = SX0 + c + s * (17 + i * 4.4), z = SZ + 9.8;
  addBox(b, x - 1.3, x + 1.3, G, G + .45, z - 1.3, z + 1.3, stone);
  addZelkovaTree(b, { x, z, y: G + .4, scale: .8 + b.rng() * .15, seed: 30 + i + s, detail: 'low' });
}
for (const s of BOTH) for (const z of [32, 39]) { const x = SX0 + c + s * 13; addBox(b, x - .1, x + .1, G, G + 4, z - .1, z + .1, dark); addBox(b, x - .11, x + .11, G + 3, G + 3.9, z + .1, z + .13, 0xefe4c8, GLOW); }
await finishModel(b, id, { quantum: .004 });
