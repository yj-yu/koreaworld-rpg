// Red arrow gate (hongsalmun) before a school: two round posts without a roof, two bars, a row of arrows and a disc.
import { taegeuk } from '../gwana-east/parts-gate.mjs';

/** w: distance of the posts, h: their height, arrows: their number, tall: how far the middle arrows rise over the upper bar, deep: length of the posts below y. */
export function arrowGate(k, { x = 0, z = 0, y = 0, w = 5, h = 6.5, arrows = 9, tall = 1, disc = 0.3, hex = '#c2492c', deep = 3, r = 0.2, bars = [0.8, 0.93] }) {
  const f = k.at(x, z, 0, y), X = w / 2, [lo, hi] = bars.map(t => t * h);
  for (const s of [1, -1]) f.cyl(s * X, 0, -deep, h, r, r * 0.78, 8, hex, { cap: true, low: 0.75 });
  for (const v of [lo, hi]) f.beam([-X - 0.55, v, 0], [X + 0.55, v, 0], 0.16, 0.2, hex, { ends: 'both' });
  for (let i = 0; i < arrows; i++) {
    const t = -1 + 2 * (i + 1) / (arrows + 1), u = t * X, top = hi + 0.45 + (tall - 0.45) * (1 - Math.abs(t));
    f.beam([u, lo - 0.25, 0], [u, top, 0], 0.06, 0.06, hex, { ends: '' });
    for (const g of [f, f.at(0, 0, Math.PI)]) { const v = g === f ? u : -u; g.poly([[v - 0.1, top - 0.03, 0.02], [v + 0.1, top - 0.03, 0.02], [v, top + 0.24, 0.02]], hex); }
  }
  if (disc) for (const a of [0, Math.PI]) taegeuk(f.at(0, 0, a), 0, (lo + hi) / 2, 0.06, disc, { n: 6 });
  return { coll: [1, -1].map(s => [s * X - r, s * X + r, -r, r, h]) };
}
