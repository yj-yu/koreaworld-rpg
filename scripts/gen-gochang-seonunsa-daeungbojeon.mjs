// Daeungbojeon of Seonunsa, Gochang (Treasure). The Korean encyclopedia records
// 5 by 3 bays, a centre bay over 3 ja wider than the others, a gabled roof on
// multi-cluster brackets, double eaves in front and single eaves behind, four
// door leaves in the centre bay and two in the others, and one side door at the
// front of the west end. The eaves cover 26.6 x 15 m as in the aerial picture (the
// mapped outline is 24 x 14 m). Heights, the terraces, colours and the wind boards are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, HUE, addBox, addQuad, addTri, bar, brackets, column, finishModel, jitter, latticeDoors, paintedBeam, panel, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1614), id = 'gochang-seonunsa-daeungbojeon';
const G = 4, T = G + .6, F = G + 1.3, H = F + 3.9, X = 10.7, Z = 5.1;      // ground at the pivot, court terrace, floor, column head
const wood = 0x71402f, green = 0x4a6f5e, plaster = 0xc9b48a, stone = 0x938c80, dark = 0x44332a;
const xs = [-X, -6.5, -2.55, 2.55, 6.5, X], front = wallFrame('front', Z), back = wallFrame('back', Z);

// Two stone terraces: the high court wall, then the low platform of the hall.
stoneBase(b, -14.2, 14.2, 0, T, -5.4, 8.5, { course: .66, block: 1.7, hex: stone });
stoneBase(b, -12.1, 12.1, T - .1, F - .04, -6.7, 6.7, { course: .34, block: 1.35, hex: 0xa29b8e, cap: .16 });
for (const u of [-6.6, 6.6]) steps(b, { u, w: 2.5, edge: 8.5, y0: G - 2.1, y1: T, n: 8, tread: .32, base: G - 3.2, hex: stone });
steps(b, { u: 0, w: 3, edge: 6.7, y0: T, y1: F, n: 3, tread: .34, base: T - .1, hex: stone });
addBox(b, -X - .3, X + .3, F - .05, F + .04, -Z - .3, Z + .3, 0x6f6455);

// Round columns, a few of them slightly crooked in the real hall.
for (const x of xs) for (const s of BOTH) column(b, x, s * Z, F, H, .27, { hex: wood, sides: 8, footH: .24, head: green });
for (const s of BOTH) for (const z of [-1.7, 1.7]) column(b, s * X, z, F, H, .25, { hex: wood, sides: 6, footH: .24 });

// Front: lattice leaves in every bay, four in the centre and two elsewhere.
xs.slice(1).forEach((x1, i) => {
  const x0 = xs[i], a = x0 + .34, c = x1 - .34, mid = i === 2;
  bar(b, front, x0, x1, F + .04, F + .3, -.1, .12, wood);
  latticeDoors(b, front, a, c, F + .32, H - .95, { leaves: mid ? 4 : 2, vert: mid ? 4 : 6, horiz: 9, solid: .3, frame: green, lat: 0x35584c, lit: false });
  for (const [u0, u1] of [[x0, a], [c, x1]]) panel(b, front, u0, u1, F + .3, H - .5, 0, wood);
  bar(b, front, x0, x1, H - .95, H - .78, -.05, .12, wood);
  panel(b, front, x0, x1, H - .78, H - .5, .02, plaster);
});
// Rear: plaster between posts, a boarded door in the middle and vents.
xs.slice(1).forEach((x1, i) => {
  const u0 = -x1, u1 = -xs[i];
  panel(b, back, u0, u1, F, H - .4, 0, jitter(b, plaster, .06));
  for (const y of [F + .1, F + 1.25, H - 1.1]) bar(b, back, u0, u1, y, y + .17, 0, .1, wood);
  if (i % 2 === 0) for (const k of BOTH) {
    const m = (u0 + u1) / 2, l = k < 0 ? m - .95 : m + .02;
    bar(b, back, l, l + .93, i === 2 ? F + .27 : F + 1.42, H - 1.1, 0, .07, shade(wood, 1.12));
    for (const y of [.25, .75]) panel(b, back, l, l + .93, F + 1.42 + y * 1.1, F + 1.52 + y * 1.1, .085, dark);
  }
});
for (const [f, front_] of [[front, 1], [back, 0]]) {
  paintedBeam(b, f, X + .15, H - .5, .42, { bays: 5, hex: front_ ? green : 0x5b6f60, d: .14, motif: [0x8c4634, 0xb99455, 0x3f6572, 0xcfc6b0] });
  bar(b, f, -X - .4, X + .4, H - .08, H + .12, -.2, .3, wood);
  brackets(b, f, X, H + .12, 1.25, { sets: 15, levels: front_ ? 3 : 2, reach: front_ ? .3 : .24, size: .2, colors: [green, 0x7c4030, 0x3f6572], tip: 0xb99455, back: 0x9d8a68 });
}
// Name board over the centre bay.
const at = 1.12;
bar(b, front, -1.7, 1.7, H + .05, H + 1.05, at - .1, at, 0x2f4a42);
panel(b, front, -1.55, 1.55, H + .16, H + .94, at + .012, 0x1f1d1b);
signText(b, front, '대웅보전', 0, H + .26, .58, { d: at + .03, hex: 0xd9d2c0, gap: .18 });

const R = { X: 13.3, Z: 7.5, eave: H + 1.32, ridge: H + 5.8, lift: .4, sag: .26 };
const { high } = tiledRoof(b, { ...R, gx: R.X, pitch: .8, seg: 3, ridgeH: .62, ridgeW: .42, rollR: .1, rafters: { step: 1.22, r: .095, hex: green, inset: 2.1, tip: 0xb7a98c } });

// Gable ends: high posts carry the ridge beam, beams and plaster between them.
for (const s of BOTH) {
  const f = wallFrame(s > 0 ? 'right' : 'left', X), top = z => high(X, z) - .3, ring = [-Z, -3.2, -1.7, 0, 1.7, 3.2, Z];
  panel(b, f, -Z, Z, F, H, 0, plaster);
  for (let i = 1; i < ring.length; i++) { const [p, q] = [ring[i - 1], ring[i]]; addQuad(b, f(p, H, 0), f(q, H, 0), f(q, top(q), 0), f(p, top(p), 0), jitter(b, plaster, .05)); }
  for (const z of [-1.7, 1.7]) bar(b, f, z - .19, z + .19, H - .1, top(1.7) - .1, 0, .17, wood);
  for (const [y, w, h] of [[F + .08, Z, .22], [F + 1.5, Z, .18], [H - .5, Z, .34], [H + 1, Z + .4, .4], [H + 2.7, 2.7, .36]]) bar(b, f, -w, w, y, y + h, 0, .15, y > H ? 0x5d6f5e : wood);
  bar(b, f, -.2, .2, H + 3.05, top(0) - .1, 0, .13, wood);
  if (s < 0) { bar(b, f, 2.15, 4.6, F + .3, H - .75, 0, .07, green); for (const u of [2.3, 3.28]) for (let k = 0; k < 5; k++) panel(b, f, u + .08 + k * .17, u + .11 + k * .17, F + 1.1, H - .85, .085, 0xcfc3a3); }
  // Wind boards hang under the verge.
  const e = wallFrame(s > 0 ? 'right' : 'left', 13.02), n = 14;
  for (let i = 0; i < n; i++) {
    const p = -4.55 + 9.1 * i / n, q = p + 9.1 / n, m = Math.min(high(X, p), high(X, q)), lo = z => Math.max(H + 1.95, high(R.X, z) - 2.2);
    for (const [d, r] of [[0, 0], [-.05, 1]]) { const v = [e(p + .01, lo(p), d), e(q - .01, lo(q), d), e(q - .01, high(R.X, q) - .1, d), e(p + .01, high(R.X, p) - .1, d)]; addQuad(b, ...(r ? v.reverse() : v), jitter(b, 0x6b4437, .12)); }
  }
}
await finishModel(b, id, { fine: 1 });
