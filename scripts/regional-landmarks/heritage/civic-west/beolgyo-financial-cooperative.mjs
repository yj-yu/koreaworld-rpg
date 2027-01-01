// Former Beolgyo Financial Cooperative (1919): red brick under a red hipped roof, a white frieze of upright blocks and scalloped
// window heads round the whole building, and a tall white front with a curved gable over the entrance.
import { addBox, addStrut, bar, jitter, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { courses, plinth, raking, wall } from '../modern-west/parts-walls.mjs';
import { drawOpening, row } from '../modern-west/parts-openings.mjs';
import { downpipe, plaque, shrub } from '../modern-west/parts-yard.mjs';
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { arc, drops, face, nameBoard, slab } from './parts-front.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(19), b = k.b, BRICK = 0xa4573d, WHITE = 0xe9e6dd, GREEN = 0x2f5a4c, X = 5.6, Z = 4.65, FLOOR = .45, SILL = 1.35, HEAD = 3.95, TOP = 4.9, W = 1.52;
const brick = { hex: BRICK, row: .24, run: 1.3, amount: .1 }, S = sides(-X, X, -Z, Z);
const tall = { y: SILL, w: 1.15, h: HEAD - SILL, cols: 1, rows: 1, meet: .3, frame: 0x3f4745, depth: .2, lit: .25, sill: { h: .14, hex: WHITE, out: .1, lap: .06 } };
const broad = { ...tall, w: 3.1, cols: 2 };

/** Brick wall with the white frieze on top and a scalloped head over every window. */
function side(f, a, c, openings) {
  wall(b, f, a, c, 1, TOP - .62, openings, brick);
  courses(b, f, a, c, FLOOR, 1, { ...brick, hex: 0x4e5a66, d: .04 }); bar(b, f, a, c, .96, 1.04, 0, .07, 0x5d6974);
  bar(b, f, a, c, TOP - .62, TOP, 0, .06, WHITE); bar(b, f, a, c, TOP - .66, TOP - .58, 0, .12, WHITE); bar(b, f, a, c, TOP - .12, TOP + .04, 0, .2, WHITE);
  drops(b, f, a, c, TOP - .12, { h: .4, w: .11, step: .24, out: .08, hex: WHITE, d: .06 });
  for (const o of openings.filter(o => o.y === SILL)) {
    bar(b, f, o.u - o.w / 2 - .06, o.u + o.w / 2 + .06, HEAD + .16, TOP - .66, 0, .06, WHITE);
    drops(b, f, o.u - o.w / 2, o.u + o.w / 2, HEAD + .2, { h: .24, w: .27, step: .29, out: .09, hex: WHITE, kind: 'scale' });
  }
}
side(S.front, -X, -W, [{ ...broad, u: -3.42 }]); side(S.front, W, X, [{ ...broad, u: 3.42 }]);
side(S.left, -Z, Z, row([-3.3, -1.1, 1.1, 3.3], tall)); side(S.right, -Z, Z, row([-3.3, -1.1, 1.1, 3.3], tall));
side(S.back, -X, X, [...row([-4, -1.6, 4], tall), { u: 1.3, y: FLOOR, w: 1, h: 2.2, kind: 'door', leaves: 1, hex: GREEN, glass: .3 }]);
plinth(b, -X, X, -Z, Z, FLOOR, 0x8b8880, { lip: .06 });
// Green curtains behind the two broad windows, as in the photograph.
for (const s of [-1, 1]) for (let i = 0; i < 14; i++) panel(b, S.front, s * 3.42 - 1.5 + i * .215, s * 3.42 - 1.5 + i * .215 + .1, SILL + .06, HEAD - .06, -.185, jitter(b, 0x3f7565, .12));

const roof = hip(k, { X, Z, top: TOP, pitch: .5, over: .42, cover: { ...COVER.tin, step: .5, rows: 2, round: .3, lo: '#7d3230', hi: '#94403c', ridge: '#6b2a29', under: '#c9c5b8', edge: '#2f5a4c' } });
for (const [f, h] of [[S.front, X], [S.back, X], [S.left, Z], [S.right, Z]]) for (const [a, c] of f === S.front ? [[-h - .45, -W], [W, h + .45]] : [[-h - .45, h + .45]]) bar(b, f, a, c, roof.eave - .16, roof.eave, .36, .5, GREEN);
for (const [f, U] of [[S.front, [-1.78, 1.78]], [S.right, [-2.2, 2.2]], [S.left, [-2.2, 2.2]]]) for (const u of U) downpipe(b, f, u, .2, TOP - .2, GREEN);

// ---- white front: straight sides, scooped shoulders, a low point with a round crown ----
{
  const f = S.front, D = .5, scoop = arc(W, 6.13, .38, 1.5, 1, 5);
  const half = [[W, 5.75], ...scoop.slice(1), [W - .38, 6.52], [.98, 6.62], [.34, 7.12], [.18, 7.22], [0, 7.26]];
  const P = [[-W, 3.4], [W, 3.4], ...half, ...half.slice(0, -1).reverse().map(([u, y]) => [-u, y])];
  slab(b, f, P, -.3, D, WHITE, { back: true, edge: shade(WHITE, .9) });
  raking(b, f, [[-1, 6.6], [-.34, 7.12], [0, 7.26], [.34, 7.12], [1, 6.6]], WHITE, { layers: [[-.1, .05, D + .08]], back: -.3 });
  // Blind arched light with a keystone, and the thin segmental moulding below it.
  const hole = [[-.23, 5.68], [.23, 5.68], ...arc(0, 6.28, .23, 0, 1, 8)];
  slab(b, f, [[-.33, 5.6], [.33, 5.6], ...arc(0, 6.28, .33, 0, 1, 8)], D, D + .05, WHITE); face(b, f, hole, D + .055, 0x9a9c98); for (const y of [5.86, 6.06, 6.26]) bar(b, f, -.22, .22, y - .012, y + .012, D + .05, D + .07, WHITE);
  const band = arc(0, 2.35, 2.75, .32, .68, 10); band.slice(1).forEach((q, i) => { const p = band[i]; slab(b, f, [[q[0], q[1]], [p[0], p[1]], [p[0], p[1] + .07], [q[0], q[1] + .07]], D, D + .07, WHITE); });
  for (const y of [3.75, 4.3]) bar(b, f, -W, W, y - .012, y + .012, D, D + .012, shade(WHITE, .82));
  // Porch: two piers, a deep blank fascia, wooden boards on both piers.
  for (const s of [-1, 1]) {
    bar(b, f, s < 0 ? -W : .82, s < 0 ? -.82 : W, FLOOR, 3.4, -.05, D, WHITE); bar(b, f, s < 0 ? -W - .03 : .82, s < 0 ? -.82 : W + .03, -3, FLOOR + .5, 0, D + .04, 0x5d6974);
    nameBoard(b, f, s * 1.05, 1.55, 2.62, .25, 0x7a3a28, { marks: 5, d: D, ink: 0x2a1812 });
    bar(b, f, s * 1.05 - .15, s * 1.05 + .15, 1.5, 1.55, D, D + .07, 0xc49a4a); bar(b, f, s * 1.05 - .15, s * 1.05 + .15, 2.62, 2.67, D, D + .07, 0xc49a4a);
  }
  panel(b, f, -.82, .82, 2.55, 3.4, D - .02, WHITE);
  bar(b, f, -W - .1, W + .1, 2.72, 3.42, .1, D + .42, WHITE); bar(b, f, -W - .16, W + .16, 3.36, 3.46, .1, D + .5, shade(WHITE, .94));
  drawOpening(b, f, { kind: 'door', u: 0, y: FLOOR, w: 1.64, h: 2.1, leaves: 2, glass: .55, hex: 0x5a4032, lit: 1, depth: .02, d: .05, wallHex: WHITE });
  steps(b, { u: 0, w: 1.9, edge: Z + D + .06, y0: 0, y1: FLOOR, n: 2, tread: .34, hex: 0x9a958a });
  for (const [x, h] of [[-W + .1, 2.6], [0, 1.3], [W - .1, 2.4]]) addStrut(b, [x, x ? 5.6 : 7.2, Z - .1], [x, x ? 5.7 + h : 7.2 + h, Z - .1], .03, 0x3b3f3f);
}

// Granite kerbed beds in front of both windows with evergreen shrubs, and the record stone.
for (const s of [-1, 1]) {
  const [a, c] = s < 0 ? [-X, -1.95] : [1.95, X];
  for (let i = 0; i < 4; i++) addBox(b, a + (c - a) * i / 4, a + (c - a) * (i + 1) / 4 - .015, -1.5, .5, Z + 1.35, Z + 1.55, jitter(b, 0xa7a297, .07));
  for (const x of [a, c - .2]) addBox(b, x, x + .2, -1.5, .5, Z + .1, Z + 1.35, 0x9f9a8f); addBox(b, a + .2, c - .2, -1, .38, Z + .1, Z + 1.35, 0x5e4c3b);
  for (const [t, r] of [[.24, .62], [.72, .75]]) shrub(b, a + (c - a) * t, Z + .8, r, .4, t < .5 ? 0x48623a : 0x5f6f3c, Math.round(t * 20 + s + 3));
}
plaque(b, 2.9, Z + 2.2);

const MAP = -1.0186;
await publish(k, {
  id: 'beolgyo-financial-cooperative', town: 'boseong', record: '79-0002260000000-36', name: '보성 구 벌교금융조합', en: 'Former Beolgyo Financial Cooperative, Boseong',
  ...anchor([34.845723, 127.342662], MAP, [1, .35], MAP + Math.PI),
  footprint: [[-6.1, -5.2], [6.1, -5.2], [6.1, 6.4], [-6.1, 6.4]],
  coll: [[-X, X, -Z, Z, 7], [-W, W, Z, Z + .9, 7.2], ...[-1, 1].map(s => [s < 0 ? -X : 1.95, s < 0 ? -1.95 : X, Z, Z + 1.55, .5])],
  documented: 'Built in 1919 in an eclectic manner on Renaissance lines, one storey, 104.13 m2, brick. Curved white gable, scalloped window heads, frieze, red roof and green gutters follow the photographs. Only a small outline is mapped at the official point; the documented area and the proportions of the photograph give 11.2 x 9.3 m there, facing the street.',
  estimated: 'heights, exact position within the plot, number of windows on the sides and the rear, the iron-doored vault inside is not modelled.',
});
