// The clothes stall: trousers with flowers for the field, quilted waistcoats in winter, socks in bundles, sun hats in summer. Racks at the back, a heap on the table that
// everybody digs in.
// ESTIMATED: colours, how much hangs there.
import { hash, tint } from '../../nature/kit.js';
import { STEEL, counter, face, pick, tag, varied } from './parts.js';

const PRINT = [[.62, .16, .34], [.36, .2, .5], [.18, .34, .56], [.76, .36, .2], [.2, .42, .34], [.8, .54, .62], [.24, .24, .3], [.86, .76, .5]];

/** One piece on a hanger: shoulders at y, the front to the customers */
function garment(S, x, y, z, long, wide, col, seed) {
  const low = wide * (1.05 + .2 * hash(seed, 1, 59));
  const F = [[x - wide / 2, y, z], [x + wide / 2, y, z], [x + low / 2, y - long, z + .03], [x - low / 2, y - long, z + .03]];
  face(S, F, col, [0, 0, 1]);
  face(S, F, tint(col, .6), [0, 0, -1]);
  // flowers on it: a few light dots
  for (let i = 0; i < 4; i++) {
    const [a, b] = [x + (hash(seed, i, 60) - .5) * wide * .7, y - long * (.2 + .65 * hash(seed, i, 61))];
    S.quad([a - .02, b, z + .045], [a + .02, b, z + .045], [a + .02, b + .04, z + .045], [a - .02, b + .04, z + .045], tint(col, 1.7));
  }
}

export function clothes(h, { month, goods }) {
  const { far, near, seed, drop } = h;
  const top = counter(h, pick([[.9, .88, .84], [.3, .36, .5]], seed), { w: 2.4, d: .9 });
  const rail = 1.78;
  for (const x of [-1.2, 1.2]) far.bar([x, -drop, -.7], [x, rail, -.7], .025, .025, 3, STEEL);
  near.bar([-1.22, rail, -.7], [1.22, rail, -.7], .02, .02, 4, STEEL);
  const n = goods === 2 ? 9 : 6;
  for (let i = 0; i < 3; i++) far.box((i - 1) * .78, rail - .95, -.74, .74, .9, .1, pick(PRINT, seed + i * 3), { bottom: true });
  for (let i = 0; i < n; i++) garment(near, (i - (n - 1) / 2) * 2.2 / n, rail - .03, -.64 + (i % 2) * .03, .78, .24, pick(PRINT, seed + i), seed + i);
  // the heap on the table, folded pieces beside it
  far.rock(-.45, top, .1, .62, .16, .36, pick(PRINT, seed + 1), { seed, sides: 7, rows: 1, sunk: .2, rough: .3, top: pick(PRINT, seed + 4) });
  for (let i = 0; i < 8; i++) near.box(-.45 + (hash(seed, i, 62) - .5) * .9, top + .1, .1 + (hash(seed, i, 63) - .5) * .5, .22, .06, .16, varied(pick(PRINT, seed + i), seed, i, .5), { yaw: i });
  for (let i = 0; i < 6; i++) near.box(.6 + (i % 3 - .5) * .24, top + Math.floor(i / 3) * .07, .12, .2, .065, .3, pick([[.9, .9, .9], [.3, .3, .34], [.8, .5, .56]], i + seed));
  if (month >= 4 && month <= 9) for (let i = 0; i < 3; i++) near.bar([.35 + i * .34, top + .16, -.16], [.35 + i * .34, top + .19, -.16], .17, .16, 8, pick(PRINT, seed + i * 2), 1).bar([.35 + i * .34, top + .19, -.16], [.35 + i * .34, top + .28, -.16], .09, .07, 7, pick(PRINT, seed + i * 2), 1);
  tag(h, pick(['무조건 만원', '몸뻬 바지', '두 장 만원'], seed), .5, top + .42, .52);
}
