// Parts of the charnel hall: a niche in a white moulded frame with a scalloped head, round windows with a thick rim, a ringed finial.
import { fill, round_, surround } from '../churches-east/parts-walls.mjs';
import { range } from '../stations/parts-site.mjs';

const { PI, abs, cos, sin } = Math;

/** Round window at height y in a wall z metres from the axis. */
export function porthole(f, u, y, z, r, { rim = '#b1a998', n = 14 } = {}) {
  const P = q => Array.from({ length: n }, (_, i) => [u + q * cos(i / n * 2 * PI), y + q * sin(i / n * 2 * PI)]), g = f.at(0, z);
  surround(g, P(r), .11, .1, rim, { closed: true }); fill(g, P(r), .03, '#1f2122'); g.box(u - .02, u + .02, y - r, y + r, .03, .05, '#55524c', { skip: 'nbt' }); g.box(u - r, u + r, y - .02, y + .02, .03, .05, '#55524c', { skip: 'new' });
}
/** Shrine niche before a wall: w by h with a body d deep whose recess ends at `back`, fluted posts, a head whose lower edge hangs in five scallops, a crest of leaves. */
export function niche(f, { w, h, d, hex, stone, sill = .55, back = .1 }) {
  const a = w / 2, p = .34, i = a - p, top = h - .62, c = f.v(hex, .01), dim = c.map(v => v * .82);
  for (const m of [-1, 1]) {
    f.box(m > 0 ? i : -a, m > 0 ? a : -i, 0, h, 0, d, hex, { skip: 'nb' }); f.box(m * (a - p / 2) - p / 2 - .06, m * (a - p / 2) + p / 2 + .06, 0, .3, 0, d + .07, hex, { skip: 'nb' });
    for (const g of [-.08, .08]) f.poly([[m * (a - p / 2) + g - .025, .4, d + .008], [m * (a - p / 2) + g + .025, .4, d + .008], [m * (a - p / 2) + g + .025, h - .5, d + .008], [m * (a - p / 2) + g - .025, h - .5, d + .008]], dim);
  }
  // Back of the recess: white below, a round headed field of dressed stone above the shelf.
  fill(f, [[-i, 0], [i, 0], [i, h], [-i, h]], back, hex); const A = round_(0, sill + .5, 2 * i - .5, top - sill - .45, { n: 12 }); fill(f, A, back + .015, stone); surround(f, A, .1, .06, hex, { base: back });
  f.box(-i, i, 0, sill, 0, d - .12, hex, { skip: 'nb' }); f.box(-i, i, sill, sill + .1, 0, d - .04, hex, { skip: 'n' });
  range(3, r => range(3, s => f.poly([[-.32 + s * .22, sill + .7 + r * .36, back + .02], [-.12 + s * .22, sill + .7 + r * .36, back + .02], [-.12 + s * .22, sill + 1.02 + r * .36, back + .02], [-.32 + s * .22, sill + 1.02 + r * .36, back + .02]], f.v(stone, .06))));
  // Head with its scalloped underside, a strip for each step.
  const n = 20, low = u => top - .06 - .16 * (1 - abs(u) / i) + .1 * abs(sin((u / i + 1) * 2.5 * PI));
  range(n, q => { const x = -i + 2 * i * q / n, y = x + 2 * i / n, [s, t] = [low(x), low(y)]; f.poly([[x, s, d], [y, t, d], [y, h, d], [x, h, d]], c); f.poly([[x, s, back], [y, t, back], [y, t, d], [x, s, d]], dim); });
  for (const [y, e, o] of [[h, .1, .08], [h + .1, .12, .16]]) f.box(-a - o, a + o, y, y + e, 0, d + o, hex, { skip: 'n' });
  // Crest: leaves that grow towards the middle.
  range(9, q => { const u = (q - 4) * .2, s = .42 - abs(q - 4) * .075, y = h + .22; f.poly([[u - .11, y, d - .1], [u + .11, y, d - .1], [u + .08, y + s * .65, d - .06], [u, y + s, d - .02], [u - .08, y + s * .65, d - .06]], c.map(v => v * (q % 2 ? .9 : 1))); f.poly([[u + .11, y, d - .16], [u - .11, y, d - .16], [u - .08, y + s * .65, d - .12], [u, y + s, d - .08], [u + .08, y + s * .65, d - .12]], dim); });
}
/** Finial like that of a pagoda: ribbed dark drum, bowl, rod with rings, small jewel. h: height of all of it. */
export function ringFinial(k, x, z, y, h, { dark = '#4a5450', green = '#7f9f90' } = {}) {
  const at = t => y + h * t, L = [[0, .05, .98, .98], [.05, .26, .72, .7], [.26, .3, .92, .92], [.3, .42, .86, .34]];
  L.forEach(([a, b, r0, r1], i) => k.cyl(x, z, at(a), at(b), r0, r1, 16, i === 1 ? dark : green, { cap: true }));
  range(12, i => { const g = k.at(x, z, i / 12 * 2 * PI); g.box(-.05, .05, at(.05), at(.26), .66, .78, green, { skip: 'nbt' }); });
  k.cyl(x, z, at(.42), at(.95), .07, .05, 6, dark);
  range(5, i => { const v = at(.48 + i * .085), r = .27 - i * .025; k.cyl(x, z, v - .05, v, r * .6, r, 10, dark); k.cyl(x, z, v, v + .05, r, r * .5, 10, dark); });
  k.cyl(x, z, at(.92), at(.965), .05, .13, 8, dark); k.cyl(x, z, at(.965), at(1), .13, .02, 8, dark);
}
