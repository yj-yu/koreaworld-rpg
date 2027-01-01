// Daeungbojeon of Naesosa, Buan (Treasure). The Buan digital encyclopedia records
// 3 by 3 bays, a hipped-gable roof, multi-cluster brackets (2 sets between the
// columns of the centre bay, 1 in the side bays), a rubble terrace with a low
// platform, natural stones under the columns, stouter corner columns, folding
// doors cut with flowers, and bare timber that has lost its paint. The eaves
// cover 20 x 14 m as in the aerial picture (the mapped outline is 18 x 13 m). Heights, stair and joinery are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, HUE, addBox, addEntasisPillar, addPolyFrustum, addQuad, bar, brackets, finishModel, jitter, panel, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1633), id = 'buan-naesosa-daeungbojeon';
const G = 4, T = G + 1.3, F = G + 2, H = F + 3.85, X = 7.4, Z = 4.65;
const wood = 0x7d6a55, pale = 0x95826a, dark = 0x51443a, plaster = 0xb9a988, stone = 0x8b857a;
const xs = [-X, -2.6, 2.6, X], zs = [-Z, -1.6, 1.6, Z];

// Rubble terrace against the slope, and the low platform of the hall.
stoneBase(b, -10.4, 10.4, 0, T, -5.9, 8.9, { course: .74, block: 1.3, hex: stone, cap: .2, lip: .03 });
stoneBase(b, -8.9, 8.9, T - .05, F - .02, -6.1, 6.1, { course: .42, block: 1.1, hex: 0x969084, cap: .14, lip: .04 });
steps(b, { u: 0, w: 3.4, edge: 8.9, y0: G - 2, y1: T, n: 10, tread: .33, base: G - 3.4, hex: stone });
steps(b, { u: 0, w: 3, edge: 6.1, y0: T, y1: F, n: 3, tread: .34, base: T - .05, hex: stone });
addBox(b, -X - .3, X + .3, F - .05, F + .03, -Z - .3, Z + .3, 0x6f6455);

// Columns on natural stones. The corner ones swell and are thicker.
for (const x of xs) for (const z of zs) {
  const cx = Math.abs(x) === X, cz = Math.abs(z) === Z; if (!cx && !cz) continue;
  const r = cx && cz ? .33 : .27;
  addPolyFrustum(b, { cx: x, cz: z, y0: F - .02, y1: F + .24, r0: r * 2, r1: r * 1.45, sides: 7, hex: jitter(b, stone, .12) });
  addEntasisPillar(b, x, z, F + .22, H, r, r * (cx && cz ? 1.1 : 1.02), r * .84, jitter(b, wood, .06), 8);
}

// Flower lattice: slanted bars, carved blossoms on every crossing, and a rail of leaves below.
const bloom = [0x9b7f5e, 0xa88d6b, 0x8c7a62, 0x94735a];
function flowerLeaf(f, u0, u1, y0, y1, n, kind) {
  const w = u1 - u0, sill = y0 + .82, a = u0 + .09, c = u1 - .09, top = y1 - .09;
  panel(b, f, u0, u1, y0, y1, 0, shade(wood, .85));
  panel(b, f, a, c, sill, top, .02, 0x5b4c3c);
  for (const [p, q] of [[u0, a], [c, u1]]) bar(b, f, p, q, y0, y1, 0, .08, pale);
  for (const [p, q] of [[y0, y0 + .1], [sill - .1, sill], [top, y1]]) bar(b, f, a, c, p, q, 0, .07, pale);
  panel(b, f, a + .05, c - .05, y0 + .15, sill - .15, .03, jitter(b, 0x86725a, .06));
  const g = (c - a) / n, m = Math.round((top - sill) / g / 1.12), h = (top - sill) / m, t = .016;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const x = a + (i + .5) * g, y = sill + (j + .5) * h, r = g * .46, k = r * .42, hex = jitter(b, bloom[kind ? (j + kind) % 4 : (i + j) % 4], .1);
    if ((i + j) % 2 === 0) for (const s of BOTH) { const p = [x - g / 2, y - s * h / 2], q = [x + g / 2, y + s * h / 2]; addQuad(b, f(p[0], p[1] - t, .035), f(q[0], q[1] - t, .035), f(q[0], q[1] + t, .035), f(p[0], p[1] + t, .035), pale); }
    addQuad(b, f(x - r, y, .055), f(x, y - k, .06), f(x + r, y, .055), f(x, y + k, .06), hex);
    addQuad(b, f(x - k, y, .062), f(x, y - r, .058), f(x + k, y, .062), f(x, y + r, .058), shade(hex, 1.18));
  }
}
const front = wallFrame('front', Z), back = wallFrame('back', Z);
xs.slice(1).forEach((x1, i) => {
  const x0 = xs[i], n = i === 1 ? 4 : 2, a = x0 + (i === 1 ? .32 : .5), c = x1 - (i === 1 ? .32 : .5), w = (c - a) / n;
  bar(b, front, x0, x1, F + .03, F + .3, -.1, .13, wood);
  for (const [p, q] of [[x0, a], [c, x1]]) panel(b, front, p, q, F + .3, H - .4, 0, i === 1 ? wood : plaster);
  for (const p of [a - .1, c]) bar(b, front, p, p + .1, F + .3, H - .85, 0, .1, dark);
  for (let k = 0; k < n; k++) flowerLeaf(front, a + k * w + .012, a + (k + 1) * w - .012, F + .32, H - .87, i === 1 ? 4 : 5, i === 1 ? k + 1 : 0);
  bar(b, front, x0, x1, H - .86, H - .7, -.05, .12, wood);
  panel(b, front, x0, x1, H - .7, H - .4, .01, plaster);
});
// Rear and sides: plaster, posts, rails, boarded doors.
const wall = (f, grid, doors) => grid.slice(1).forEach((u1, i) => {
  const u0 = grid[i];
  panel(b, f, u0, u1, F, H - .3, 0, jitter(b, plaster, .07));
  for (const y of [F + .08, F + 1.2, H - 1.05]) bar(b, f, u0, u1, y, y + .17, 0, .1, wood);
  const d = doors[i]; if (!d) return;
  const m = (u0 + u1) / 2, k = d === 2 ? [m - .98, m + .01] : [m - .5];
  for (const l of k) { bar(b, f, l, l + .97, F + .25, H - 1.05, 0, .07, pale); for (let q = 1; q < 4; q++) panel(b, f, l + q * .24, l + q * .24 + .02, F + .3, H - 1.1, .078, dark); for (const y of [F + .7, F + 2.1]) panel(b, f, l, l + .97, y, y + .1, .085, wood); }
});
wall(back, xs, [2, 2, 2]);
wall(wallFrame('right', X), zs, [0, 0, 1]); wall(wallFrame('left', X), zs, [1, 0, 0]);

// Three tiers of brackets all round, bare timber.
for (const [side, U, dist, sets] of [['front', X, Z, 7], ['back', X, Z, 7], ['left', Z, X, 5], ['right', Z, X, 5]]) {
  const f = wallFrame(side, dist);
  bar(b, f, -U - .12, U + .12, H - .42, H - .08, -.05, .14, wood);
  bar(b, f, -U - .5, U + .5, H - .08, H + .12, -.2, .3, pale);
  brackets(b, f, U, H + .12, 1.35, { sets, levels: 3, reach: .34, size: .25, colors: [pale, wood, 0x88755d], tip: 0xa8957b, back: 0x8f7f66 });
}
const at = 1.24;
bar(b, front, -1.6, 1.6, H + .02, H + 1.02, at - .1, at, 0x6b5a48);
panel(b, front, -1.45, 1.45, H + .13, H + .91, at + .012, 0x24211e);
signText(b, front, '대웅보전', 0, H + .23, .58, { d: at + .03, hex: 0xd6cfbd, gap: .14 });

tiledRoof(b, { X: 10, Z: 7, eave: H + 1.45, ridge: H + 5.7, gx: 5.85, zg: 3.15, lift: .85, sag: .3, pitch: 1, seg: 2, ridgeH: .6, ridgeW: .4, rollR: .11, gable: 0x75624d, rafters: { step: 1.38, r: .1, hex: pale, inset: 2.05, tip: 0xa8957b } });
await finishModel(b, id, { fine: 1 });
