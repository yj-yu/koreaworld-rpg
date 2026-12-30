// The single plants of a bed, seen from near by. Those of the farmyards (countryside/yard/garden.js) are used where the crop is the same.
import { hash, tint } from '../../nature/kit.js';
import { PLANTS } from '../../countryside/yard/garden.js';
import { strip } from '../barriers/lay.js';

const POLE = [.62, .6, .55];
const STRING = [.8, .78, .7];

/** A tuft of leaves in the colour of the crop */
const tuft = leaves => ({ cost: 2 * leaves, draw(S, u, y, v, bed, q) {
  const h = bed.height * (.95 + .15 * q);
  for (let k = 0; k < leaves; k++) {
    const a = (k + q) / leaves * 2 * Math.PI;
    S.blade(u + .12 * Math.sin(a), y, v + .12 * Math.cos(a), h, .07 + .12 * h, a, .12 + .16 * h, tint(bed.colour, .85 + .35 * hash(k, Math.floor(q * 99), 51)));
  }
} });
const known = (name, cost) => ({ cost, draw: (S, u, y, v, bed, q, day) => PLANTS[name].draw(S, u, y, v, bed.grown, q, day) });
/** Ears of maize and the leaves that hang from the stalk */
const maize = { cost: 14, draw(S, u, y, v, bed, q) {
  S.bar([u, y, v], [u, y + bed.height, v], .014, .008, 3, tint(bed.colour, .95));
  for (let k = 0; k < 4; k++) S.blade(u, y + bed.height * (.25 + .17 * k), v, .22 * bed.grown, .08, k * 2.4 + q * 6, .42 * bed.grown, tint(bed.colour, .9 + .3 * q));
} };

// every: metres between plants, lines: rows of plants on a bed. RDA (2016-08-26) gives 60 to 70 by 30 to 40 cm for cabbages in two rows; the others ESTIMATED
const SORTS = {
  pepper: { every: .45, lines: 1, ...known('pepper', 26) },
  cabbage: { every: .4, lines: 2, ...known('cabbage', 20) },
  radish: { every: .3, lines: 2, ...known('radish', 10) },
  lettuce: { every: .25, lines: 2, ...known('lettuce', 8) },
  garlic: { every: .15, lines: 3, ...tuft(2) },
  onion: { every: .15, lines: 3, ...tuft(2) },
  scallion: { every: .14, lines: 2, ...tuft(2) },
  maize: { every: .3, lines: 1, ...maize },
};
const LEAFY = { every: .35, lines: 1, ...tuft(4) };

/** Plants on a bed from -half to half, further apart where they would take more than most triangles. at(u): height of the top of the bed */
export function plantsOf(S, bed, { half, v, at, seed, day, most }) {
  const young = bed.crop === 'pepper' && bed.grown < .5; // seedlings are only a few leaves
  const { every, lines, cost, draw } = (!young && SORTS[bed.crop]) || LEAFY;
  const n = Math.min(Math.floor((2 * half - .3) / every), Math.floor(most / cost / lines));
  for (let l = 0; l < lines; l++) {
    for (let i = 0; i < n; i++) {
      const q = hash(seed + 61 * l, i, 52);
      const u = (half - .15) * ((i + .5) / n * 2 - 1);
      draw(S, u, at(u) - .01, v + (l - (lines - 1) / 2) * .6 / Math.max(1, lines - 1), bed, q, day);
    }
  }
}

/** Poles with two strings along peppers, taller ones for tomatoes. Answers the triangles they took */
export function stakes(S, bed, half, v, at) {
  if (bed.crop !== 'pepper' && bed.crop !== 'tomato') return 0;
  const from = S.tris;
  const high = bed.crop === 'tomato' ? 1.7 : 1.15;
  const n = Math.max(1, Math.round(half * 2 / 1.6));
  const place = i => (half - .1) * (i / n * 2 - 1);
  for (let i = 0; i <= n; i++) S.bar([place(i), at(place(i)) - .15, v], [place(i), at(place(i)) + high, v], .014, .012, 3, POLE);
  for (const h of [.4, .75]) strip(S, [place(0), at(place(0)) + h * high, v], [place(n), at(place(n)) + h * high, v], .006, [0, 1, 0], STRING);
  return S.tris - from;
}
