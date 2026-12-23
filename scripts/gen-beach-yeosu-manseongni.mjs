// Manseongni black sand beach, Manheung-dong, Yeosu: the sea front between the
// coast road and the dark sand. A timber deck lies on the sea wall, with seat
// steps down to the beach, a name sign, a sun shade, a basalt-faced shower hut
// and a lifeguard chair, all shut for the winter. The sand follows the ground
// model; the arrangement and the sizes of the parts are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(3141), id = 'beach-yeosu-manseongni';
const G = 5, T = G + .75, X0 = -20, X1 = 24, Z0 = -2.5, Z1 = 8;   // pivot ground, deck, deck plan
const plank = 0x776a5b, plankDark = 0x4a4037, conc = 0xa19e96, stone = 0x616164, sand = 0x474747, steel = 0x7f878b, white = 0xc9c8c2, paint = 0x3d6070, wood = 0x786048;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });

// Black sand, laid on the ground model (heights above the pivot ground).
const sx = [-44, -36, -28, -20, -12, -4, 4, 12, 20, 28, 36, 44], sz = [8, 10, 12, 16, 20, 26, 32, 38, 44];
const sy = [[.6, 0, -.5, -.9, -1.3, -1.5, -1.7, -1.8, -1.8, -1.9, -1.9, -1.8], [-.8, -1.2, -1.6, -1.8, -2.1, -2.2, -2.2, -2.2, -2.1, -2.1, -2, -1.9], [-2.3, -2.5, -2.7, -2.8, -2.7, -2.5, -2.4, -2.3, -2.2, -2.1, -2, -2],
  [-3.5, -3.3, -3.1, -2.9, -2.8, -2.6, -2.5, -2.4, -2.3, -2.2, -2.1, -2.1], [-3.6, -3.4, -3.2, -3, -2.9, -2.7, -2.6, -2.5, -2.5, -2.4, -2.3, -2.3], [-3.8, -3.5, -3.4, -3.2, -3, -2.9, -2.9, -2.8, -2.7, -2.6, -2.5, -2.5],
  [-4, -3.7, -3.5, -3.4, -3.2, -3.1, -3, -2.9, -2.9, -2.9, -2.8, -2.8], [-4.1, -3.9, -3.7, -3.5, -3.4, -3.3, -3.2, -3.2, -3.1, -3.1, -3, -3], [-4.2, -4.1, -3.9, -3.7, -3.6, -3.5, -3.4, -3.4, -3.3, -3.3, -3.3, -3.2]];
const at = (list, v) => { let i = 0; while (i < list.length - 2 && v > list[i + 1]) i++; return [i, Math.min(1, Math.max(0, (v - list[i]) / (list[i + 1] - list[i])))]; };
const ground = (x, z) => { const [i, t] = at(sx, x), [j, s] = at(sz, z), m = r => sy[r][i] * (1 - t) + sy[r][i + 1] * t; return G + m(j) * (1 - s) + m(j + 1) * s; };
{ const nx = 20, xs = Array.from({ length: nx + 1 }, (_, i) => -40 + i * 4), zs = [9.6, 11, 12.5, 14.5, 17, 20, 23.5, 27, 31, 35, 39, 42];
  const end = x => 1 - Math.max(0, Math.abs(x) - 30) / 26;                    // the patch narrows at both ends
  const h = (x, z, i, j) => ground(x, z) + (i % nx && j < zs.length - 1 ? .13 + .05 * Math.sin(x * .7 + z * .5) + (z < 26 ? .04 * Math.sin(z * 2 + x * .3) : 0) : -.35);
  const P = (i, j) => { const z = 9.6 + (zs[j] - 9.6) * end(xs[i]); return [xs[i], h(xs[i], z, i, j), z]; };
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx; i++) addQuad(b, P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), shade(sand, (j > 7 ? .74 : 1) * (.96 + b.rng() * .08)));
}
for (let i = 0; i < 26; i++) { const x = -34 + b.rng() * 68, z = 14 + b.rng() * 17, r = .12 + b.rng() * .3; addPolyFrustum(b, { cx: x, cz: z, y0: ground(x, z) - .1, y1: ground(x, z) + .1 + r * .55, r0: r, r1: r * .55, sides: 6, hex: jitter(b, stone, .2), angleOff: b.rng() * 3 }); }

// Sea wall: cast panels with a drip edge, above a rubble toe.
const front = wallFrame('front', Z1);
slab(X0, X1, 0, T - .2, Z0, Z1 - .05, shade(conc, .72));
for (let x = X0; x < X1 - .1; x += 4) if (!(x >= -8 && x < 8)) {
  panel(b, front, x + .03, x + 3.97, 1, T - .45, 0, jitter(b, conc, .08));
  for (const y of [G - .95, G - .1]) panel(b, front, x + .03, x + 3.97, y, y + .03, .01, shade(conc, .6));
  panel(b, front, x + .5, x + .62, G - .9, G - .2, .012, 0x4a4742);          // weep streak
}
for (const [a, c] of [[X0, -8], [8, X1]]) for (let x = a + .3; x < c; x += .62) for (let k = 0; k < 2; k++) { const r = .3 + b.rng() * .4, u = x + b.rng() * .4, z = Z1 + .3 + k * .75 + b.rng() * .3, y = ground(u, z); addPolyFrustum(b, { cx: u, cz: z, y0: y - .3, y1: y + r * (k ? .7 : 1.1) + .12, r0: r * 1.15, r1: r * .55, sides: 5, hex: jitter(b, 0x62615f, .22), altHex: jitter(b, 0x54534f, .2), angleOff: b.rng() * 6 }); }

// Deck boards run along the wall.
slab(X0 - .1, X1 + .1, T - .3, T - .05, Z0, Z1 + .12, plankDark);
for (let i = 0; i < 24; i++) { const z = Z0 + i * .442; for (let k = 0, x = X0 - .1; k < 4; k++, x += 11.05) addQuad(b, [x + .01, T, z + .43], [x + 11.04, T, z + .43], [x + 11.04, T, z + .012], [x + .01, T, z + .012], jitter(b, plank, .11)); }
bar(b, wallFrame('front', Z1 + .12), X0 - .1, X1 + .1, T - .3, T, 0, .03, shade(plank, .8));
slab(X0 - .1, X1 + .1, G - .4, G + .5, Z0 - .4, Z0, conc);                      // one step up from the road side
slab(X0 - .1, X1 + .1, G - .4, G + .25, Z0 - .8, Z0 - .4, shade(conc, 1.06));

// Seat steps between two flights down to the sand.
const S = 8, tiers = 7, dy = (T - (G - 2.3)) / tiers;
for (let i = 0; i < tiers; i++) {
  const y = T - (i + 1) * dy, z = Z1 + i * .8;
  slab(-S + 2, S - 2, 0, y, z, z + .8, shade(conc, i % 2 ? 1.02 : .93));
  bar(b, wallFrame('front', z + .8), -S + 2, S - 2, y - .05, y + .004, 0, .02, shade(conc, .7));
  for (const x of [-4, 0, 4]) { slab(x - 1.6, x + 1.6, y, y + .05, z + .12, z + .6, jitter(b, plank, .1)); }
  for (const s of BOTH) for (let k = 0; k < 2; k++) { const c = s * (S - 1.1); slab(c - .9, c + .9, 0, y + dy / 2 * (1 - k), z + k * .4, z + (k + 1) * .4, shade(conc, k ? .98 : 1.08)); panel(b, wallFrame('front', z + (k + 1) * .4), c - .9, c + .9, y + dy / 2 * (1 - k) - .05, y + dy / 2 * (1 - k), .005, 0x8d7a3c); }
}
for (const s of BOTH) for (const x of [S - 2, S - .1]) handrail(b, [[s * x, T - dy * .5, Z1 + .3], [s * x, G - 2.25, Z1 + 5.5]], { h: .95, step: 1.8, rails: 2, r: .028, hex: steel });

// Railing with timber top rail and wires.
const rail = (x0, z0, x1, z1) => {
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 2), p = (t, y) => [x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t];
  for (let i = 0; i <= n; i++) { const [x, , z] = p(i / n, 0); addBox(b, x - .05, x + .05, T, T + 1.08, z - .05, z + .05, shade(plankDark, 1.15)); }
  for (const y of [.25, .5, .75]) addStrut(b, p(0, T + y), p(1, T + y), .012, steel);
  const v = Math.abs(x1 - x0) > Math.abs(z1 - z0); slab(Math.min(x0, x1) - (v ? .05 : .08), Math.max(x0, x1) + (v ? .05 : .08), T + 1.06, T + 1.13, Math.min(z0, z1) - (v ? .08 : .05), Math.max(z0, z1) + (v ? .08 : .05), wood);
};
rail(X0, Z1, -S, Z1); rail(S, Z1, X1, Z1); rail(X0, 0, X0, Z1); rail(X1, 0, X1, Z1);

// Name sign: cut letters on a rough black stone, read from the deck and the sea.
{ const x0 = 9.2, x1 = 21.6, z = 5.2, y1 = T + 2.35;
  slab(x0 - .3, x1 + .3, T - .1, T + .8, z - .4, z + .4, 0x77756f);
  for (let i = 0; i < 9; i++) { const w = (x1 - x0) / 9, a = x0 + i * w; for (const [s, f] of [[1, wallFrame('front', z + .24)], [-1, wallFrame('back', -z + .24)]]) panel(b, f, s > 0 ? a : -a - w, s > 0 ? a + w : -a, T + .8, y1, 0, jitter(b, 0x3f4043, .1)); }
  slab(x0, x1, T + .8, y1, z - .235, z + .235, 0x3f4043); slab(x0 - .06, x1 + .06, y1, y1 + .09, z - .3, z + .3, 0x55565a);
  for (const [s, f] of [[1, wallFrame('front', z + .24)], [-1, wallFrame('back', -z + .24)]]) { signText(b, f, '만성리검은모래해변', s * (x0 + x1) / 2, T + 1.14, 1.02, { d: .05, hex: 0xd6d0bf, gap: .2, wide: .9 }); panel(b, f, s * (x0 + x1) / 2 - 5.6, s * (x0 + x1) / 2 + 5.6, T + .94, T + .98, .03, 0x9a8a5c); }
}

// Sun shade: four timber frames under a slatted roof, with benches.
{ const x0 = -17.6, x1 = -9.4, z0 = 1.6, z1 = 6, H = T + 2.75;
  for (const x of [x0, (x0 + x1) / 2, x1]) { for (const z of [z0, z1]) { addBox(b, x - .1, x + .1, T, H, z - .1, z + .1, wood); addBox(b, x - .15, x + .15, T, T + .14, z - .15, z + .15, steel); } slab(x - .08, x + .08, H - .06, H + .18, z0 - .7, z1 + .7, shade(wood, .85)); for (const [z, s] of [[z0, 1], [z1, -1]]) addStrut(b, [x, H - .75, z], [x, H - .02, z + s * .75], .055, wood); }
  for (const z of [z0, z1]) slab(x0 - .5, x1 + .5, H - .02, H + .16, z - .07, z + .07, shade(wood, .92));
  for (let i = 0; i < 26; i++) { const x = x0 - .5 + i * .368; slab(x, x + .1, H + .18, H + .34, z0 - .8, z1 + .8, jitter(b, wood, .1)); }
  for (const [a, c] of [[x0 + .6, x0 + 3.4], [x1 - 3.4, x1 - .6]]) { for (let k = 0; k < 4; k++) slab(a, c, T + .42, T + .48, 3.4 + k * .16, 3.53 + k * .16, jitter(b, plank, .1)); for (const x of [a + .3, c - .4]) slab(x, x + .1, T, T + .42, 3.45, 4, 0x4c5256); slab(a, c, T + .74, T + .9, 3.36, 3.41, plank); for (const x of [a + .35, c - .35]) addStrut(b, [x, T + .42, 3.42], [x, T + .9, 3.38], .025, 0x4c5256); }
}

// Shower hut on the road side: split black stone, shutters down for the winter.
{ const x0 = 14.6, x1 = 23.4, z0 = -2.2, z1 = 1.6, H = T + 2.7, f = wallFrame('front', (z1 - z0) / 2, (x0 + x1) / 2, (z0 + z1) / 2), bk = wallFrame('back', (z1 - z0) / 2, (x0 + x1) / 2, (z0 + z1) / 2), U = (x1 - x0) / 2, V = (z1 - z0) / 2;
  addBox(b, x0 + .02, x1 - .02, T, H, z0 + .02, z1 - .02, 0x35363a);
  const stones = (g, u0, u1) => { for (let j = 0; j < 9; j++) { const y = T + j * .3; let u = u0; while (u < u1 - .02) { const w = Math.min(u1 - u, .45 + b.rng() * .5); panel(b, g, u + .012, u + w - .012, y + .012, y + .288, .012, jitter(b, stone, .2)); u += w; } } };
  stones(f, -U, -3); stones(f, -.35, .35); stones(f, 3, U); stones(wallFrame('left', U, (x0 + x1) / 2, (z0 + z1) / 2), -V, V); stones(wallFrame('right', U, (x0 + x1) / 2, (z0 + z1) / 2), -V, V); stones(bk, -U, U);
  for (const [u0, u1] of [[-3, -.35], [.35, 3]]) { bar(b, f, u0, u1, T, T + 2.35, -.05, .02, 0x59646b); for (let k = 0; k < 11; k++) bar(b, f, u0 + .1, u1 - .1, T + .06 + k * .2, T + .23 + k * .2, .02, .05, jitter(b, 0x9aa3a5, .05)); bar(b, f, u0, u1, T + 2.28, T + 2.6, 0, .16, 0x7d878a); }
  bar(b, f, -U, U, H - .12, H + .5, -.05, .1, paint);
  signText(b, f, '샤워장', -1.67, H - .02, .4, { d: .12, hex: 0xdedcd2 }); signText(b, f, '탈의실', 1.67, H - .02, .4, { d: .12, hex: 0xdedcd2 });
  slab(x0 - .25, x1 + .25, H + .5, H + .66, z0 - .25, z1 + .55, 0xaeb0ac); slab(x0 - .1, x1 + .1, H - .12, H + .5, z0 - .1, z1 - .1, shade(paint, .9));
  for (const u of [-1.67, 1.67]) slab((x0 + x1) / 2 + u - .3, (x0 + x1) / 2 + u + .3, H + .42, H + .48, z1 + .2, z1 + .34, 0xe8d9ae, GLOW);
  signText(b, bk, '만성리해변', 0, T + 1.2, .5, { d: .04, hex: 0xd0ccbd });
  // open foot wash beside the hut
  slab(11, 13.8, T, T + .1, -1.6, .9, shade(conc, .8)); for (const x of [11.7, 13.1]) { addPolyFrustum(b, { cx: x, cz: -.6, y0: T + .1, y1: T + 2.2, r0: .06, r1: .06, sides: 8, hex: steel }); addStrut(b, [x, T + 2.14, -.6], [x, T + 2.14, -.1], .03, steel); addPolyFrustum(b, { cx: x, cz: -.1, y0: T + 2.02, y1: T + 2.12, r0: .11, r1: .04, sides: 8, hex: steel }); addStrut(b, [x, T + .7, -.6], [x, T + .62, -.38], .025, steel); }
}

// Lifeguard chair on the sand, its seat boarded over.
{ const x = -22, z = 21, y = ground(x, z), h = y + 2.5;
  for (const s of BOTH) for (const t of BOTH) addStrut(b, [x + s * .85, y - .3, z + t * .85], [x + s * .55, h, z + t * .5], .055, white);
  for (const s of BOTH) { addStrut(b, [x + s * .72, y + 1, z - .7], [x + s * .72, y + 1, z + .7], .035, white); addStrut(b, [x - .72, y + 1, z + s * .7], [x + .72, y + 1, z + s * .7], .035, white); }
  for (let k = 1; k < 7; k++) { const t = k / 7; addStrut(b, [x - .5, y + 2.5 * t, z - .85 + .35 * t], [x + .5, y + 2.5 * t, z - .85 + .35 * t], .025, white); }
  slab(x - .75, x + .75, h, h + .1, z - .7, z + .7, wood); slab(x - .6, x + .6, h + .1, h + .95, z - .35, z + .35, 0x9c4a35); slab(x - .7, x + .7, h + .95, h + 1.02, z - .45, z + .45, 0xb9b6ab);
  for (const s of BOTH) for (const t of BOTH) addStrut(b, [x + s * .7, h + .1, z + t * .65], [x + s * .7, h + 2, z + t * .65], .03, white);
  slab(x - .9, x + .9, h + 2, h + 2.08, z - .85, z + .85, 0xa8583c);
}
{ const x = -13.5, z = 7.7, f = wallFrame('back', -7.62, x, 0); slab(x - 1, x + 1, T + 1.25, T + 2.5, z - .04, z + .04, 0xb8b6ac); for (const u of [-.8, .8]) slab(x + u - .04, x + u + .04, T, T + 1.3, z - .04, z + .04, steel);
  panel(b, f, -.95, .95, T + 2.1, T + 2.45, .03, 0x9b4231); signText(b, f, '수영금지', 0, T + 2.16, .23, { d: .04, hex: 0xe6e2d6 }); signText(b, f, '겨울철 폐장', 0, T + 1.62, .22, { d: .04, hex: 0x33393d }); }
for (const x of [X0 + .5, -8.6, 8.6, X1 - .5]) { const z = Z1 - .5; addPolyFrustum(b, { cx: x, cz: z, y0: T, y1: T + 4.2, r0: .09, r1: .055, sides: 8, hex: 0x3f474c }); addPolyFrustum(b, { cx: x, cz: z, y0: T, y1: T + .3, r0: .16, r1: .13, sides: 8, hex: 0x3f474c }); addStrut(b, [x, T + 4.15, z], [x, T + 4.3, z - 1.1], .04, 0x3f474c); slab(x - .13, x + .13, T + 4.26, T + 4.34, z - 1.5, z - .7, 0x3f474c); slab(x - .1, x + .1, T + 4.23, T + 4.262, z - 1.45, z - .75, 0xe9dcb4, GLOW); }
// Left out in winter: parasols and rings under a tied tarpaulin, a lifebuoy post, a map board and two litter bins.
{ const x = 2, z = -.9; for (let k = 0; k < 7; k++) addStrut(b, [x - 1.5 + (k % 3) * .1, T + .16 + Math.floor(k / 3) * .22, z - .3 + (k % 3) * .28], [x + 1.6 - (k % 2) * .2, T + .16 + Math.floor(k / 3) * .22, z - .3 + (k % 3) * .28], .11, [0x8f4a3e, 0xb3ad9d, 0x4c6b7a][k % 3]);
  const c = [[-.62, .02], [-.5, .62], [-.1, .86], [.35, .78], [.62, .02]]; for (let i = 1; i < c.length; i++) { const [p, q] = [c[i - 1], c[i]]; addQuad(b, [x + 1, T + q[1], z + q[0]], [x + 1, T + p[1], z + p[0]], [x - 1.1, T + p[1], z + p[0]], [x - 1.1, T + q[1], z + q[0]], jitter(b, 0x4d6672, .08)); }
  for (const u of [-.6, .5]) for (let i = 1; i < c.length; i++) addStrut(b, [x + u, T + c[i - 1][1] + .02, z + c[i - 1][0]], [x + u, T + c[i][1] + .02, z + c[i][0]], .018, 0xa79b80); }
{ const x = 7.2, z = 7.4; slab(x - .05, x + .05, T, T + 1.9, z - .05, z + .05, white); slab(x - .45, x + .45, T + .85, T + 1.85, z - .1, z - .04, 0xa4513c);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, c = (i + 1) / 10 * 6.2832; addStrut(b, [x + .3 * Math.cos(a), T + 1.35 + .3 * Math.sin(a), z - .17], [x + .3 * Math.cos(c), T + 1.35 + .3 * Math.sin(c), z - .17], .06, i % 5 ? 0xb2553d : 0xcfccc2); } }
{ const x = -5.5, z = -1.6, k = wallFrame('back', -z + .07, x, 0); for (const u of [-1.1, 1.1]) slab(x + u - .06, x + u + .06, T, T + 2.2, z - .06, z + .06, 0x474f54); slab(x - 1.1, x + 1.1, T + .75, T + 2.1, z - .05, z + .05, 0x5b686e);
  panel(b, k, -1, 1, T + .82, T + 2.02, .012, 0xb9bcb2); panel(b, k, -1, 1, T + 1.76, T + 2.02, .02, paint); signText(b, k, '만흥동 안내도', 0, T + 1.81, .16, { d: .03, hex: 0xe2dfd4 });
  const pts = [[-.7, 1.7], [-.2, 1.62], [.05, 1.35], [.1, 1.1], [.5, .84]]; addQuad(b, k(.1, T + .84, .02), k(.98, T + .84, .02), k(.98, T + 1.74, .02), k(-.3, T + 1.74, .02), 0x7f9fae); for (let i = 1; i < pts.length; i++) addStrut(b, k(pts[i - 1][0], T + pts[i - 1][1], .03), k(pts[i][0], T + pts[i][1], .03), .02, 0x4b4b4b); panel(b, k, -.18, -.02, T + 1.3, T + 1.44, .04, 0xa0442f); }
for (const x of [-7, -6.45]) { addPolyFrustum(b, { cx: x + 14.6, cz: -1.8, y0: T, y1: T + .85, r0: .2, r1: .24, sides: 10, hex: x < -6.8 ? 0x4d6350 : 0x4f5d66 }); addPolyFrustum(b, { cx: x + 14.6, cz: -1.8, y0: T + .85, y1: T + 1, r0: .26, r1: .1, sides: 10, hex: 0x7f878b }); }

await finishModel(b, id, { quantum: .002, fine: .8 });
