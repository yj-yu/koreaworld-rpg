// Former Daejeon branch of the Korea Development Bank (1937): a block of pinkish stone on a granite base, four octagonal columns
// in a recess before the banking hall, wrought grilles, a dark granite portal and a crest of terracotta leaves round the roof.
import { addBox, addPolyFrustum, addStrut, bar, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { flat, parapet, rect } from '../../../lib/modern-kit.mjs';
import { cornice, plinth, wall } from '../modern-west/parts-walls.mjs';
import { drawOpening } from '../modern-west/parts-openings.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { pent, COVER } from '../modern-east/parts-roofs.mjs';
import { drops } from '../civic-west/parts-front.mjs';
import { crest, framed, grille, shutter, tablet } from './parts-bank.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(37), b = k.b, STONE = 0xb1917d, PALE = 0xc0a592, TERRA = 0x86694f, DARK = 0x62675f, GRANITE = 0xa79f93, IRON = 0x34393a;
const X = 11.95, Z = 9.85, FLOOR = 1.1, BAND = 9.75, TOP = 12.3, HALL = 7.85, DEEP = -.95;
const ashlar = { hex: STONE, row: .56, run: 4.6, amount: .06, bond: .07 }, S = sides(-X, X, -Z, Z);
const LOW = { y: 2.05, h: 2.95, frame: IRON, cols: 2, rows: 3, depth: .3, lit: .14 }, HIGH = { y: 6.95, h: 2.3, frame: IRON, cols: 2, rows: 2, depth: .3, lit: .14 };

/** The tall light of a bay: grilled window, framed field, upper window, one pale stone border round all three. */
const bay = (u, w) => [{ ...LOW, u, w }, { ...HIGH, u, w, cols: w > 2 ? 3 : 2 }];
function dressBay(f, u, w, d = 0) {
  const a = u - w / 2, c = u + w / 2;
  grille(b, f, a + .02, c - .02, LOW.y, LOW.y + LOW.h, { d: d - .12 }); framed(b, f, a, c, 5.25, 6.7, PALE, { d });
  for (const s of [a - .2, c]) bar(b, f, s, s + .2, LOW.y - .2, HIGH.y + HIGH.h + .2, d, d + .06, PALE);
  for (const y of [LOW.y - .2, 5.02, 6.75, HIGH.y + HIGH.h]) bar(b, f, a, c, y, y + .2, d, d + .09, PALE);
}

// ---- banking hall: closed corners, five lights to the street behind the columns, two wide and one narrow light on each side ----
for (const s of [-1, 1]) {
  const [a, c] = s < 0 ? [-X, -HALL] : [HALL, X];
  wall(b, S.front, a, c, FLOOR, BAND, bay(s * 9.85, 1.1), ashlar); dressBay(S.front, s * 9.85, 1.1);
  const q = [[s * HALL, 0, Z], [s * HALL, 0, Z + DEEP], [s * HALL, BAND, Z + DEEP], [s * HALL, BAND, Z]]; b.pushQuad(0, ...(s < 0 ? q : q.reverse()), shade(STONE, .8));
}
wall(b, S.front, -HALL, HALL, FLOOR, BAND, [...bay(-4.95, 3), ...bay(4.95, 3), { ...HIGH, u: 0, w: 2.3 }], { ...ashlar, d: DEEP });
for (const s of [-1, 1]) dressBay(S.front, s * 4.95, 3, DEEP);
framed(b, S.front, -1.35, 1.35, 5.75, 6.75, PALE, { d: DEEP });
b.pushQuad(0, [-HALL, BAND, Z + DEEP], [HALL, BAND, Z + DEEP], [HALL, BAND, Z], [-HALL, BAND, Z], shade(STONE, .55));
for (const u of [-7.2, -2.65, 2.65, 7.2]) {
  addPolyFrustum(b, { cx: u, cz: Z - .5, y0: FLOOR, y1: BAND, r0: .47, r1: .45, sides: 8, hex: PALE, rotation: Math.PI / 8 });
  addBox(b, u - .52, u + .52, FLOOR, FLOOR + .35, Z - .95, Z - .02, GRANITE);
  addBox(b, u - .5, u + .5, BAND - .22, BAND, Z - .95, Z - .03, TERRA, 0, { bottom: true });
}
for (const [f, s] of [[S.left, 1], [S.right, -1]]) {
  const U = [s * 7.95, s * 3.35, s * -1.75], W = [1.1, 2.5, 2.5], small = f === S.right ? [{ u: 6.6, y: 7.2, w: 1.1, h: 1.6, cols: 1, rows: 1, meet: .5, frame: PALE, lit: .2 }] : [];
  wall(b, f, -Z, Z, FLOOR, BAND, [...U.flatMap((u, i) => bay(u, W[i])), ...small], ashlar); U.forEach((u, i) => dressBay(f, u, W[i]));
}
wall(b, S.back, -X, X, FLOOR, BAND, [-8.5, -4.5].map(u => ({ ...HIGH, u, w: 1.6 })), ashlar);
plinth(b, -X, X, -Z, Z + .02, FLOOR, GRANITE, { lip: .1 });

// ---- crown: fluted terracotta band, plain attic, three mouldings and the crest of leaves ----
for (const [f, h] of [[S.front, X], [S.left, Z], [S.right, Z], [S.back, X]]) {
  bar(b, f, -h, h, BAND, BAND + .5, 0, .05, TERRA); bar(b, f, -h - .1, h + .1, BAND + .5, BAND + .62, 0, .13, PALE);
  if (f !== S.back) drops(b, f, -h, h, BAND + .48, { h: .4, w: .14, step: .34, out: .1, hex: PALE });
  wall(b, f, -h, h, BAND + .62, TOP - .55, [], ashlar);
  cornice(b, f, -h, h, TOP - .55, { h: .14, out: .1, hex: PALE }); cornice(b, f, -h, h, TOP - .41, { h: .22, out: .2, hex: STONE }); cornice(b, f, -h, h, TOP - .19, { h: .22, out: .34, hex: TERRA });
  if (f !== S.back) crest(b, f, -h - .3, h + .3, TOP + .02, { h: .42, step: .5, d: .28, hex: TERRA });
}
parapet(b, rect(-X, X, -Z, Z), TOP - .3, .5, STONE, { t: .45 }); flat(b, rect(-X + .4, X - .4, -Z + .4, Z - .4), TOP - .3, 0x7f7a72);
addBox(b, -7.4, -2.2, TOP - .3, TOP + 2.1, -8.6, -3.8, shade(STONE, .95)); addBox(b, -7.55, -2.05, TOP + 2.1, TOP + 2.28, -8.75, -3.65, PALE);
addBox(b, -1.6, 2.6, TOP - .3, TOP + 1.05, -7.6, -4.6, shade(STONE, .9));
for (const x of [-1.1, 0, 1.1]) addStrut(b, [x, TOP - .3, Z - 1.4], [x, TOP + (x ? 3.4 : 4.6), Z - 1.4], .035, 0xc9cccb);

// ---- portal of dark polished granite, stepped back to a roller shutter ----
{
  const f = S.front, W = 2.12, H = 5.45, w = 1.02, h = 4;
  for (const s of [-1, 1]) for (const [a, c, out] of [[w + .3, W, .2], [w, w + .3, -.18]]) bar(b, f, s < 0 ? -c : a, s < 0 ? -a : c, 0, H, DEEP, out, DARK);
  bar(b, f, -w - .3, w + .3, h + .3, H, DEEP, .2, DARK); bar(b, f, -w, w, h, h + .3, DEEP, -.18, shade(DARK, 1.15));
  for (const s of [-1, 1]) { const q = [[s * w, .5, Z - .18], [s * w, .5, Z - .6], [s * w, h, Z - .6], [s * w, h, Z - .18]]; b.pushQuad(0, ...(s < 0 ? q : q.reverse()), shade(DARK, .6)); }
  b.pushQuad(0, f(-w, h, -.6), f(w, h, -.6), f(w, h, -.18), f(-w, h, -.18), shade(DARK, .5));
  bar(b, f, -W - .1, W + .1, H, H + .22, DEEP, .32, shade(DARK, 1.25)); bar(b, f, -w - .42, w + .42, h + .42, h + .52, .2, .28, shade(DARK, 1.3));
  tablet(b, f, 0, 4.66, 2.3, .52, 8, { hex: shade(DARK, .7), ink: 0xa9aba0, d: .2 });
  shutter(b, f, -w, w, .5, 3.3, { d: -.6, hex: 0xb8a37f }); panel(b, f, -w, w, 3.3, h, -.59, 0x6d7478, 2); bar(b, f, -w, w, 3.24, 3.36, -.6, -.5, IRON);
  steps(b, { u: 0, w: 2.7, edge: Z + .22, y0: 0, y1: .5, n: 3, tread: .34, hex: GRANITE });
}

// ---- lower rear wing towards the yard: a void two storeys high, small square lights, a delivery shutter below a green hood ----
{
  const x0 = -14.55, x1 = -2.75, z0 = -23, z1 = -4.65, H = 8.9, A = sides(x0, x1, z0, z1), f = A.left, hole = { u: -8.4, y: .5, w: 4.8, h: 5.2 };
  const small = { w: 1.05, frame: IRON, cols: 1, rows: 1, meet: .5, depth: .16, lit: .2 }, U = [-21.4, -19.3, -17.2, -15.4];
  const lights = [...U.map(u => ({ ...small, u, y: 4.1, h: 1.45 })), ...U.slice(2).map(u => ({ ...small, u, y: 1.15, h: 1.25 }))];
  wall(b, f, z0, z1, .5, H, [...lights, { u: -12.7, y: .9, w: 2.1, h: 4.8, cols: 2, rows: 4, frame: IRON, depth: .22, lit: .6 }, { ...hole, depth: 2.2, cols: 1, rows: 1, frame: shade(STONE, .7), lit: 0 }], ashlar);
  const back = (u, y, d) => f(u, y, d - 2.17); panel(b, back, hole.u - 2.4, hole.u + 2.4, .5, 5.7, 0, shade(STONE, .85));
  drawOpening(b, back, { kind: 'door', u: -8.6, y: .5, w: 1.7, h: 2.6, leaves: 2, glass: .8, hex: 0x5c5148, depth: 0, d: .02, wallHex: STONE, lit: 1 });
  shutter(b, f, -22.6, -18.4, .05, 2.7, { d: .02, hex: 0x8d97a0 });
  pent(k.at(x0, -20.5, -Math.PI / 2), -2.7, 2.7, 3.6, 2.95, 1.1, { cover: { ...COVER.tin, step: .3, lo: '#2f7a63', hi: '#3d8d74', edge: '#255f4e' } });
  wall(b, A.back, -x1, -x0, .5, H, [12, 8.6, 5.2].flatMap(u => [{ ...small, u, y: 4.1, h: 1.45 }, { ...small, u, y: 1.15, h: 1.25 }]), ashlar);
  wall(b, A.right, Z, -z0, .5, H, [20, 15].map(u => ({ ...small, u, y: 4.1, h: 1.45 })), ashlar); wall(b, A.front, x0, -X, .5, H, [], ashlar);
  plinth(b, x0, x1, z0, z1, .5, GRANITE, { lip: .06 });
  for (const [g, a, c] of [[f, z0, z1], [A.back, -x1, -x0], [A.front, x0, -X], [A.right, Z, -z0]]) { cornice(b, g, a, c, H - .12, { h: .24, out: .16, hex: TERRA, lap: g === A.right ? 0 : .16 }); }
  crest(b, f, z0, z1, H + .1, { h: .28, step: .6, d: .1, hex: TERRA });
  parapet(b, rect(x0, x1, z0, z1), H - .1, .24, STONE, { t: .35 }); flat(b, rect(x0 + .3, x1 - .3, z0 + .3, z1 - .3), H - .1, 0x8b867d);
  addBox(b, -10.8, -4, H - .1, H + 2.7, -21, -12.5, shade(STONE, .93)); addBox(b, -10.95, -3.85, H + 2.7, H + 2.85, -21.15, -12.35, PALE);
}
for (const [f, u] of [[S.left, -3.7], [S.right, 5], [S.right, -9.3]]) downpipe(b, f, u, .3, BAND - .1, 0x6d665d);

const MAP = -2.676;
await publish(k, {
  id: 'daejeon-industrial-bank', town: 'daejeon', record: '79-0000190000000-25', name: '구 산업은행 대전지점', en: 'Former Korea Development Bank, Daejeon Branch',
  ...anchor([36.330367, 127.431149], MAP, [1.55, 3.05], MAP),
  footprint: [[-14.8, -23.2], [-2.5, -23.2], [-2.5, -10.1], [12.2, -10.1], [12.2, 10.3], [-12.2, 10.3], [-12.2, -4.4], [-14.8, -4.4]],
  coll: [[-X, X, -Z, Z, TOP], [-14.55, -2.75, -23, -4.65, 8.9]],
  documented: 'Built in 1937 as the Daejeon branch of the Joseon Siksan Bank, a bank until 1997, 1,291.76 m2. Granite base, terracotta bands at the head of the upper storey and the octagonal columns below them are named in the record; window bays, grilles, dark portal, rear wing with its void and roof houses follow the photographs. Outline and heading from the regional map.',
  estimated: 'heights from the proportions of the photographs, the rear wall, the pattern of the grilles, the marks on the tablet. Bus shelter, street stalls and advertising are left out.',
});
