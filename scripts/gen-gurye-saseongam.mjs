// Saseongam, Gurye: Yurigwangjeon (Yaksajeon), the hall that stands on tall
// posts in a cleft of the crags on Osan. The mapped roof outline is 13.5 by
// 7 m. Published guides give a rock cleft about 20 m high, three large
// pillars under the front, stone stairs on the right and a 1997 date. Seen from
// above, bare rock stands west and north of the roof, and a paved terrace on the
// east side leads to steps that go down towards the lower court; bays, heights
// and brackets are estimates. The crag is reduced
// to boulders bedded in the slope, because the game terrain has no cliff.
import { BOTH, HUE, addBox, addTri, addPolyFrustum, addStrut, bar, brackets, column, finishModel, jitter, latticeDoors, paintedBeam, panel, paving, shade, startModel, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(544), id = 'gurye-saseongam';
const G = 4, B = G + 1.3, F = G + 8.6, H = F + 2.75, X = 4.35, Z = 1.95;   // slope at the pivot, plinth, hall floor, column head
const red = 0x7d3a2b, green = 0x3b6c5a, stone = 0x9d968a, rock = 0x86807a, wood = 0x6f4733;

// Crag: upright fractured block with ledges, flat facets and a broken top.
function crag(cx, y0, y1, cz, rx, rz, { hex = rock, n = 8, taper = .66, tilt = [0, 0] } = {}) {
  const lev = [0, .2, .38, .4, .63, .66, .86, 1], wide = [1.12, 1.04, 1.02, .97, .95, .88, .84, taper], a0 = b.rng() * 6;
  const base = Array.from({ length: n }, () => .74 + b.rng() * .5);
  const P = lev.map((t, j) => base.map((r, i) => { const a = a0 + (i + (b.rng() - .5) * .25) / n * Math.PI * 2, k = r * wide[j] * (.93 + b.rng() * .14); return [cx + Math.cos(a) * rx * k + tilt[0] * t, y0 + (y1 - y0) * t + (j ? (b.rng() - .5) * .35 : 0), cz + Math.sin(a) * rz * k + tilt[1] * t]; }));
  for (let j = 0; j + 1 < lev.length; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, c = shade(b.rng() < .17 ? 0x74735f : hex, .84 + b.rng() * .3); addTri(b, P[j][i], P[j + 1][i], P[j + 1][k], c); addTri(b, P[j][i], P[j + 1][k], P[j][k], c); }
  const m = P.at(-1), c = [cx + tilt[0], y1 + .25, cz + tilt[1]];
  for (let i = 0; i < n; i++) addTri(b, m[i], c, m[(i + 1) % n], jitter(b, 0x7d7c69, .12));
}
crag(-9.7, 0, G + 12.2, -3.6, 3.6, 4.1, { tilt: [.4, .3] }); crag(-14.2, 0, G + 9, -3, 3.9, 3.9, { hex: 0x7d7872, tilt: [-.3, .2] }); crag(-8.4, 0, G + 6.2, 1.9, 1.9, 2.1, { hex: 0x8d8780 }); crag(-12.6, 0, G + 4.4, 2.2, 2.4, 2, { hex: 0x807a71 });
crag(5, 0, G + 10, -6.4, 3.1, 2.4, { hex: 0x7d7872, tilt: [.2, -.2] }); crag(-4.8, 0, G + 10.8, -6.9, 3.9, 2.5, { hex: 0x86807a, tilt: [0, -.2] });
crag(1.7, 0, F - .75, -3, 3, 2.7, { taper: .8, hex: 0x88827a }); crag(-3.6, 0, F - .8, -2.9, 2.7, 2.6, { hex: 0x7f7a73, taper: .8 }); crag(.4, 0, G + 9, -7.2, 3, 2, { hex: 0x7b766f });

// Masonry plinth on the slope, stone post feet and the tall timber frame.
stoneBase(b, -5.9, 5.3, 0, B, -3.6, 3.7, { course: .75, block: 1.4, hex: stone, cap: .2 });
const xs = [-X, -1.5, 1.5, X], zs = [-Z, 0, Z], deckX = 5.25, deckZ = 2.95;
const pz = 2.05;
for (const x of [-4.05, 0, 4.05]) { // the three great pillars
  addPolyFrustum(b, { cx: x, cz: pz, y0: B, y1: B + .3, r0: .85, r1: .8, sides: 8, hex: 0x968f84 });
  addPolyFrustum(b, { cx: x, cz: pz, y0: B + .3, y1: B + 1.35, r0: .62, r1: .52, sides: 10, hex: 0xb0a99c });
  addPolyFrustum(b, { cx: x, cz: pz, y0: B + 1.35, y1: F - .72, r0: .43, r1: .36, sides: 12, hex: red });
  addPolyFrustum(b, { cx: x, cz: pz, y0: F - 1.35, y1: F - .9, r0: .385, r1: .38, sides: 12, hex: green });
  for (const s of BOTH) addStrut(b, [x + s * .2, F - 2.1, pz], [x + s * 1.25, F - .66, pz], .11, red);
  addBox(b, x - .16, x + .16, F - .72, F - .36, -Z, 2.6, 0x693327, 0, { bottom: true });
  addStrut(b, [x, F - 2.1, pz - .2], [x, F - .7, .7], .11, red);
}
addBox(b, -X - .7, X + .7, F - .74, F - .34, pz - .2, pz + .2, 0x73392b, 0, { bottom: true });

// Deck with joist ends, and the balustrade that runs round the hall.
addBox(b, -deckX, deckX, F - .12, F, -deckZ + .4, deckZ, 0x8a6446, 0, { bottom: true });
for (const s of BOTH) addBox(b, -deckX + .05, deckX - .05, F - .36, F - .12, s * 2.35 - .1, s * 2.35 + .1, red, 0, { bottom: true });
for (let i = 0; i <= 12; i++) { const x = -5 + i * 10 / 12; addBox(b, x - .07, x + .07, F - .28, F - .12, -2.4, deckZ + .06, wood, 0, { bottom: true }); }
function railing(f, u0, u1) {
  const n = Math.round((u1 - u0) / 1.05);
  bar(b, f, u0, u1, F, F + .14, -.05, .05, red); bar(b, f, u0, u1, F + .5, F + .57, -.035, .035, green);
  for (let i = 0; i < n; i++) { const a = u0 + i * (u1 - u0) / n, w = (u1 - u0) / n; panel(b, f, a + .1, a + w - .1, F + .14, F + .5, 0, jitter(b, 0x4f7a68, .06)); panel(b, f, a + w * .34, a + w * .66, F + .27, F + .37, .012, 0x2b2c29); }
  for (let i = 0; i <= n; i++) { const u = u0 + i * (u1 - u0) / n; bar(b, f, u - .045, u + .045, F, F + .86, -.03, .1, 0x8a4632); }
  addStrut(b, f(u0, F + .9, .06), f(u1, F + .9, .06), .05, red);
}
railing(wallFrame('front', deckZ - .06), -deckX, deckX); railing(wallFrame('left', deckX - .06), -deckZ + .4, deckZ); railing(wallFrame('right', deckX - .06), .1, deckZ - .4);

// The painted hall.
for (const x of xs) for (const z of zs) if (z || Math.abs(x) === X) column(b, x, z, F, H, .17, { hex: red, sides: 8, head: green, footH: .12, foot: wood });
addBox(b, -X, X, F, H + .75, -Z + .04, Z - .04, 0x6c4030);
for (const [side, U, dist, cols] of [['front', X, Z, xs], ['back', X, Z, xs], ['left', Z, X, zs], ['right', Z, X, zs]]) {
  const f = wallFrame(side, dist), front = side === 'front';
  for (let i = 0; i + 1 < cols.length; i++) {
    const a = cols[i] + .17, c = cols[i + 1] - .17;
    if (front || (side === 'right' && i === 0)) latticeDoors(b, f, a, c, F + .14, H - .62, { leaves: front ? 4 : 2, vert: 3, horiz: 5, solid: .27, frame: 0x78482f, lat: 0x3f6a58, lit: false, d: .02 });
    else { panel(b, f, a, c, F + .14, H - .5, .03, 0xcdc1a6); bar(b, f, a, c, F + 1.05, F + 1.2, .02, .1, red); bar(b, f, (a + c) / 2 - .07, (a + c) / 2 + .07, F + .1, H - .5, .02, .1, red); }
    bar(b, f, a, c, F, F + .16, 0, .12, red);
  }
  paintedBeam(b, f, U + .15, H - .52, .36, { bays: cols.length - 1, d: .16, hex: green, motif: [HUE.gold, HUE.teal, HUE.white] });
  bar(b, f, -U - .3, U + .3, H - .14, H + .03, -.15, .24, 0x8a4a33);
  brackets(b, f, U, H + .03, .72, { sets: side === 'back' ? 4 : front ? 8 : 3, levels: 2, reach: .24, size: .15, colors: [0x3f7a63, 0x9a4a35], tip: 0xc99b4e, back: 0xc3b28e });
}
const f = wallFrame('front', Z);
bar(b, f, -1.05, 1.05, H - .02, H + .7, .72, .82, 0x8c4430); panel(b, f, -.95, .95, H + .06, H + .62, .832, 0x24272a);
signText(b, f, '유리광전', 0, H + .16, .36, { d: .845, hex: 0xd6cfba, w: .12, gap: .14 });
tiledRoof(b, { X: 6.7, Z: 3.5, eave: H + .82, ridge: H + 3.35, gx: 4.9, zg: 1.7, lift: .58, sag: .3, pitch: .78, seg: 3, rollR: .1, ridgeH: .44, ridgeW: .32, gable: 0x94503a, rafters: { step: 1, r: .085, hex: green, inset: 1.5, tip: 0xd8c8a0 } });

// Paved terrace at the east door, and the stone stair that goes down from it along the slope.
const S0 = 5.35, S1 = 9.6, za = 4.3, zb = 6.7, N = 24, xe = 17.2, lo = G + 4.3, run = (xe - S1) / N, rise = (F - lo) / (N + 1);
stoneBase(b, S0, S1, 0, F, -3, zb, { course: .95, block: 1.7, hex: 0x8f887c, cap: .16, lip: .05 });
paving(b, S0 + .05, S1 - .05, -2.9, zb - .05, F + .015, { size: 1.4, hex: 0xaba390, bed: false });
for (let i = 0; i < 4; i++) { const n = N / 4, y = F - (i + 1) * n * rise; stoneBase(b, S1 + i * n * run, S1 + (i + 1) * n * run, G - 1, y, za, zb, { course: 1.1, block: 1.9, hex: 0x8f887c, cap: .1, lip: 0 }); }
for (let i = 0; i < N; i++) addBox(b, S1 + i * run, S1 + (i + 1) * run + .02, F - (i + 1) * rise - 1.1, F - (i + 1) * rise, za, zb, jitter(b, 0xa59d90, .07));
const post = (x, y, z) => addBox(b, x - .1, x + .1, y - .2, y + .95, z - .1, z + .1, jitter(b, 0xaaa397, .06)), bars = (p, q) => { for (const h of [.45, .85]) addStrut(b, [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], h > .5 ? .075 : .05, 0xa29b8f); };
for (const z of [za + .12, zb - .12]) { const y = x => F - (x - S1) / run * rise - rise * .5; for (let i = 0; i <= 5; i++) { const x = S1 + .2 + i * (xe - S1 - .4) / 5; post(x, y(x), z); } bars([S1, y(S1), z], [xe, y(xe), z]); }
for (const [p, q] of [[[S0 + .15, zb - .15], [S1 - .15, zb - .15]], [[S0 + .15, 3.2], [S0 + .15, zb - .15]], [[S1 - .15, -2.8], [S1 - .15, za - .1]]]) { for (let i = 0; i <= 3; i++) post(p[0] + (q[0] - p[0]) * i / 3, F, p[1] + (q[1] - p[1]) * i / 3); bars([p[0], F, p[1]], [q[0], F, q[1]]); }
await finishModel(b, id, { fine: 1 });
