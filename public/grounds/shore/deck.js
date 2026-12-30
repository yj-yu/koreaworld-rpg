// Piers on piles: light ones with planks and railings, heavy ones of concrete for ships.
//   ESTIMATED: everything but the outline. Railings 1.1 m, piles every 5 m under a light deck and every 8 m under a heavy one.
import { hash, tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { handrail } from '../masts/round.js';
import { CONCRETE, DARK, STEEL, WOOD } from '../standing/colours.js';
import { NOTE } from './format.js';
import { UP, crownOf, facing } from './body.js';

export const RAIL = 1.1;
const KIND = {
  deck: { thick: .22, pile: .11, every: 5, inset: .3, wide: 5 },
  trestle: { thick: .7, pile: .35, every: 8, inset: 1, wide: 6 },
};
const FOOT = 1.2; // metres that a pile goes on below the water

const steel = site => site.look % 3 === 0;
const colourOf = site => (site.kind === 'trestle' ? tint(CONCRETE, .85) : steel(site) ? tint(STEEL, .85) : tint(WOOD, .85 + .03 * (site.look % 8)));
const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
const lower = (p, h) => [p[0], p[1] - h, p[2]];

export function* deck(site, out) {
  const S = out.far.at(site.x, 0, site.z);
  const crown = crownOf(site);
  const { thick, pile, every, inset, wide } = KIND[site.kind];
  const colour = colourOf(site);
  const metal = site.kind === 'trestle' ? tint(CONCRETE, .7) : tint(STEEL, .7);
  for (let i = 1; i < crown.length; i++) {
    const [a, b] = [crown[i - 1], crown[i]];
    facing(S, [a.left, b.left, b.right, a.right], UP, colour);
    for (const [side, e] of [['left', 1], ['right', -1]]) {
      const o = [b.n[0] * e, 0, b.n[2] * e];
      facing(S, [a[side], b[side], lower(b[side], thick), lower(a[side], thick)], o, tint(colour, .65));
      if (site.kind === 'deck') strip(S, [a[side][0], a[side][1] + RAIL, a[side][2]], [b[side][0], b[side][1] + RAIL, b[side][2]], .03, UP, metal);
    }
    const long = Math.hypot(b.left[0] + b.right[0] - a.left[0] - a.right[0], b.left[2] + b.right[2] - a.left[2] - a.right[2]) / 2;
    const n = Math.max(1, Math.round(long / every));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const [l, r] = [mix(a.left, b.left, k / n), mix(a.right, b.right, k / n)];
      const w = Math.hypot(l[0] - r[0], l[2] - r[2]);
      const across = w < 1.4 ? 1 : Math.max(2, Math.min(4, Math.round(w / wide) + 1));
      for (let m = 0; m < across; m++) {
        const p = mix(l, r, across > 1 ? (inset + (w - 2 * inset) * m / (across - 1)) / w : .5);
        S.bar([p[0], site.water - FOOT, p[2]], lower(p, thick), pile, pile, 4, metal);
      }
    }
    yield;
  }
  for (const [s, bit] of [[crown[0], NOTE.tail], [crown.at(-1), NOTE.head]]) {
    if (!(site.notes & bit)) continue;
    const o = s === crown[0] ? crown[1] : crown.at(-2);
    facing(S, [s.left, s.right, lower(s.right, thick), lower(s.left, thick)], [s.left[0] - o.left[0], 0, s.left[2] - o.left[2]], tint(colour, .6));
  }
}

/** Railings, or kerb and bollards, and the seams of the planks, on a piece */
export function* fittings(site, out) {
  const far = out.far.at(site.x, 0, site.z);
  const near = out.near.at(site.x, 0, site.z);
  const crown = crownOf(site);
  const heavy = site.kind === 'trestle';
  const colour = steel(site) || heavy ? STEEL : tint(WOOD, .8);
  const post = 2;
  ['left', 'right'].forEach((side, k) => {
    for (let i = 1; i < crown.length; i++) {
      if (site.open[i - 1] & (k + 1)) continue;
      const [a, b] = [crown[i - 1][side], crown[i][side]];
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / post));
      handrail(far, Array.from({ length: n + 1 }, (_, j) => mix(a, b, j / n)), colour, { high: RAIL });
    }
  });
  for (const [s, bit] of [[crown[0], NOTE.tail], [crown.at(-1), NOTE.head]]) if (site.notes & bit) handrail(far, [s.left, mix(s.left, s.right, .5), s.right], colour, { high: RAIL });
  yield;
  for (let i = 1; i < crown.length; i++) {
    const [a, b] = [crown[i - 1], crown[i]];
    const long = Math.hypot(b.left[0] - a.left[0], b.left[2] - a.left[2]) || .1;
    const n = Math.min(40, Math.round(long / (heavy ? 4 : .45)));
    const w = .015 / long;
    const raise = p => [p[0], p[1] + .005, p[2]];
    for (let j = 1; j < n; j++) facing(near, [mix(a.left, b.left, j / n), mix(a.right, b.right, j / n), mix(a.right, b.right, j / n + w), mix(a.left, b.left, j / n + w)].map(raise), UP, tint(heavy ? CONCRETE : DARK, heavy ? .5 : 1 + .3 * hash(j, site.look)));
  }
}
