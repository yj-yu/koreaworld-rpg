// Auditorium of the former Mokpo Public Simsang Primary School (1929): a concrete hall of two tall storeys under a green hipped roof,
// front and flanks in brown tile with ribbed piers of dark chocolate tile, one long side plastered white, pairs of narrow arched lights.
import { addBox, bar, handrail, jitter, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { downpipe, plaque } from '../modern-west/parts-yard.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { roundDormer } from '../schools-east/parts-gables.mjs';
import { hip } from '../schools-west/parts-roofs.mjs';
import { banded, blockBase, piers, slab, spread } from '../schools-west/parts-walls.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { eyebrow, stack } from './parts-eaves.mjs';

const b = start(1929), k = kitOf(b), TILE = 0xa1835f, DARK = 0x5a3733, PLASTER = 0xe6e4dc, STONE = 0xa9a79f, WHITE = 0xecebe4, GREEN = 0x2f8f58, TRIM = 0x5b9c98;
const X = 11.2, Z = 16.45, BASE = 1.2, EAVE = 11.8, RISE = 5.6, OVER = .45, K = RISE / (X + OVER), BAYS = 9;
const LOW = { y: 1.35, h: 2.85 }, MIDDLE = { y: 6.2, h: 2.5, w: .92 }, ARCH = { y: 9.1, h: 1.75, w: .92 };
const sash = { frame: WHITE, depth: .2, lit: .15 }, tile = { hex: TILE, row: .62, run: 2.8, amount: .06 };
const side = (s, d) => wallFrame(s, d);
const arch = u => ({ u, ...ARCH, kind: 'arch', cols: 2, rows: 1, frame: WHITE, depth: .2, arch: { band: 0, sill: false, lite: true } });
// A tall light under a small arched one, as they stand over each other in every bay.
const tall = u => [{ u, ...MIDDLE, ...sash, cols: 2, rows: 2, meet: .28 }, arch(u)];
const ground = (u, w = 2.1) => ({ u, ...LOW, w, ...sash, cols: w > 1.5 ? 4 : 2, rows: 1, meet: .66 });

// Pier of dark tile, every other course set forward: the ribs that make the corners of this hall.
function ribbed(f, u, w, y1, out = .22) {
  piers(b, f, [u], w, BASE, y1, out, DARK, { amount: .02 });
  for (let y = BASE + .2; y < y1 - .1; y += .52) panel(b, f, u - w / 2 + .08, u + w / 2 - .08, y, y + .24, out + .015, jitter(b, shade(DARK, 1.35), .08));
}
const foot = (f, half) => blockBase(b, f, -half, half, 0, BASE, STONE, { row: .6, len: 1.9, out: .14, amount: .06 });

// Long sides, nine bays: white plaster towards the yard on the right, tile on the left.
for (const [name, hex] of [['right', PLASTER], ['left', TILE]]) {
  const f = side(name, X), w = 2 * Z / BAYS, U = spread(-Z, Z, BAYS), white = hex === PLASTER, O = U.flatMap(u => [ground(u), ...tall(u - .62), ...tall(u + .62)]);
  banded(b, f, -Z, Z, BASE, EAVE, O, white ? { hex, row: 4, run: 9, amount: .025 } : tile); foot(f, Z);
  for (let i = 1; i < BAYS; i++) white ? piers(b, f, [-Z + i * w], .62, BASE, EAVE - .75, .2, PLASTER, { amount: .02 }) : ribbed(f, -Z + i * w, .62, EAVE - .75);
  for (const u of U) slab(b, f, u - 1.15, u + 1.15, LOW.y - .13, LOW.y, .1, white ? STONE : shade(DARK, 1.2));
  for (const s of [-1, 1]) if (!white) ribbed(f, s * (Z - .5), .95, EAVE - .4);
  for (const i of [3, 6]) downpipe(b, f, -Z + i * w + .45, .1, EAVE - .5, 0x4b4140);
  // White stacks on the eaves, and on the yard side the long eyebrow dormer behind them.
  for (const i of [-1, 0, 1]) stack(b, (white ? 1 : -1) * (X - .1), i * w * 3 + .1, EAVE + .2, EAVE + 1.75);
  eyebrow(b, side(name, 0), -5.6, 5.6, EAVE + K * 3.1, X + OVER - 3.1, K, { hex: GREEN });
}

// Entrance front, five bays: lights in the order one, two, one, two, one, the door in the middle one.
{
  const f = side('front', Z), w = 2 * X / 5, U = spread(-X, X, 5), door = { u: 0, y: BASE + .02, w: 1.5, h: 2.55, kind: 'door', leaves: 2, glass: .55, hex: 0xe4e5df, lit: .5, depth: .25 };
  const small = { u: 0, y: 4.85, w: 1, h: .85, ...sash, cols: 2, rows: 2 }, single = u => [{ ...tall(u)[0], w: 1.15 }, { ...arch(u), w: 1.15 }];
  banded(b, f, -X, X, BASE, EAVE, [...U.flatMap((u, i) => (i % 2 ? [...tall(u - .7), ...tall(u + .7)] : single(u))), door, small, ...[0, 4].map(i => ground(U[i], 1.1))], tile); foot(f, X);
  for (const s of [-1, 1]) { ribbed(f, s * (X - .55), 1.1, EAVE - .35); for (const i of [.5, 1.5]) ribbed(f, s * i * w, .72, EAVE - .75); }
  for (const u of [-w - .62, -w + .62, w - .62, w + .62]) { panel(b, f, u - .45, u + .45, 2, 3.2, .04, WHITE); slab(b, f, u - .52, u + .52, 1.92, 2, .07, shade(TILE, .8)); }
  bar(b, f, -1.25, 1.25, 3.95, 4.13, 0, .85, DARK); for (const s of [-1, 1]) bar(b, f, s * 1.05 - .1, s * 1.05 + .1, 3.4, 3.95, 0, .5, DARK);
  addBox(b, -1.6, 1.6, -4, BASE, Z, Z + 1.3, STONE); steps(b, { u: 0, w: 3.2, edge: Z + 1.3, y0: -1.5, y1: BASE, n: 16, tread: .3, hex: STONE, cheek: false, base: -4 });
  for (const s of [-1, 1]) handrail(b, [[s * 1.5, BASE, Z + 1.3], [s * 1.5, -1.45, Z + 6.1]], { h: .9, step: 1.4, rails: 1, hex: 0xc8cbca });
}
// Stage end: a blind field of tile, the scenery hatch with green shutters between two piers, narrow lights beside it.
{
  const f = side('back', Z), P = [1.9, 4.5], O = [...[6.4, 9].flatMap(u => [...tall(u), ground(u, .95)]), { u: 3.2, y: 5.6, w: 1.75, h: 2.9, kind: 'door', leaves: 2, hex: 0x2f7a56, depth: .3 }, { ...ground(3.2, 1.5), y: 1.35, h: 2.7 }];
  banded(b, f, -X, X, BASE, EAVE, O, { ...tile, row: .5, run: 2.2 }); foot(f, X); for (const s of [-1, 1]) ribbed(f, s * (X - .55), 1.1, EAVE - .35);
  for (const u of P) { piers(b, f, [u], .45, 5.1, 10.3, .2, DARK); } bar(b, f, P[0] - .22, P[1] + .22, 4.85, 5.1, 0, .24, DARK); slab(b, f, 2.25, 4.15, 5.42, 5.6, .14, STONE, { under: true });
  ribbed(f, 7.7, .6, EAVE - .75); downpipe(b, f, 5.35, .1, EAVE - .5, 0x4b4140);
}

// Roof: green sheet on a boxed eave with a turquoise gutter, half round dormers over both ends.
for (const [f, h] of [['front', X], ['back', X]].map(([s, h]) => [side(s, Z), h]).concat([['left', Z], ['right', Z]].map(([s, h]) => [side(s, X), h]))) bar(b, f, -h, h, EAVE - .32, EAVE - .1, 0, .16, shade(PLASTER, .9));
hip(b, -X, X, -Z, Z, EAVE + .22, RISE, { hex: GREEN, step: 1.5, rib: .045, over: OVER, fascia: .3, fasciaHex: TRIM, amount: .035, ridgeR: .09 });
for (const s of [-1, 1]) roundDormer(b, 0, EAVE + .24 + K * 2.6, s * (Z + OVER - 2.6), 1.15, K, { face: s, hex: GREEN, frame: 0x3c8060 });

for (const [x, z, r] of [[-9.5, Z + 1.8, 1], [-6.6, Z + 1.6, .8], [5.6, Z + 1.7, .7], [8.9, Z + 1.8, 1]]) shrub(k, x, z, r, { y: -.95 - .12 * x, seed: Math.round(x + 20), sub: 0 });
plaque(b, 3.6, Z + 3.4, -1.75);

await publish(b, {
  id: 'mokpo-simsang-school-auditorium', record: '79-0000300000000-36', name: '구 목포공립심상소학교', en: 'Former Mokpo Public Simsang Primary School', gu: '목포', enGu: 'Mokpo',
  ...placeAt([34.786281, 126.379383], 0, [-39.7, 33.7]), ry: -.541, yOff: .5,
  footprint: [[-X - .6, -Z - .6], [X + .6, -Z - .6], [X + .6, Z + 2.6], [2.4, Z + 6.4], [-2.4, Z + 6.4], [-X - .6, Z + 2.6]],
  coll: [[-X, X, -Z, Z, EAVE], [-1.6, 1.6, Z, Z + 1.3, BASE], ...Array.from({ length: 8 }, (_, i) => [-1.6, 1.6, Z + 1.3 + i * .6, Z + 1.9 + i * .6, BASE - .318 * (i + 1)])],
  documented: 'Auditorium of 1929 of the first primary school for Japanese children in Mokpo; reinforced concrete, the front and both flanks finished in tiles of two colours, narrow arched windows on the upper floor, two storeys, 1,176.12 m2 in all.',
  estimated: 'heights, the tiled long side (partly hidden by trees in the photographs, drawn with the bays of the white one), which end is the front, the length of its steps (as the terrain of the game needs), and that the hall is the mapped building of 23 by 33.5 m about 52 m south-west of the official point, the only outline near it that fits. The brick boiler house and the bridge of the older photographs are gone and left out.',
});
