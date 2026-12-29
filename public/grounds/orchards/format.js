// Rows of the orchard tiles (public/data/grounds/orchards_*.bin), written by scripts/bake-grounds-orchards.mjs. After its middle (../format.js) every row has its kind.
//   0, a patch of tree rows: yaw in steps of a circle (../golf/format.js), fruit (fruits.js), notes (sum of NOTE), look (0 to 15, one for the whole orchard), then for each
//      row of trees where it begins, from the left end of the patch, and how long it is, both in half metres. A row of length 0 is not there
//   from 1, gear and what lies on meadows: a thing as ../pits/rows.js has them
import { hash } from '../../nature/kit.js';
import { STEPS, toSteps } from '../golf/format.js';
import { codec } from '../pits/rows.js';
import { FRUITS, lengthOf } from './fruits.js';

export const NOTE = { guessed: 1, net: 2 }; // the fruit is ESTIMATED from the region; there is a net against hail and birds over the rows
const HALF = .5;
const FIRST = 7;
const fixed = (w, d) => () => [w, d];

/** Everything but the trees: width along u, depth along v in metres. Sizes are ESTIMATED as the usual ones */
export const GEAR = {
  windbreak: { sizes: ['long'], box: ({ long }) => [long, 2] }, // a row of cedars
  shed: { box: fixed(2.8, 3.4) },
  sprayer: { box: fixed(3.4, 1.6) },                 // the low machine with a fan that blows the spray to both sides
  boxes: { notes: ['fruit'], box: fixed(3.2, 1.6) }, // crates at the harvest
  fan: { box: fixed(1.6, 1.6) },                     // against frost
  bales: { notes: ['count'], box: fixed(34, 34) },   // where they lie after a cut
  stack: { notes: ['count'], box: ({ count }) => [1.35 * Math.ceil(count / 2) + 1, 3] },
  sward: { box: fixed(28, 28) },
  fence: { sizes: ['long'], box: ({ long }) => [long, .4] },
};
const gear = codec(GEAR);
export const KINDS = ['rows', ...gear.names];
export const boxOf = s => (s.kind === 'rows' ? [s.long, s.wide] : gear.boxOf(s));

/** Numbers of a thing after its middle. rows: [[from, long] ...] in metres from the left end */
export function pack(t) {
  if (t.kind !== 'rows') {
    const [kind, ...rest] = gear.pack(t);
    return [kind + 1, ...rest];
  }
  return [0, toSteps(t.yaw), t.fruit, t.notes, t.look, ...t.rows.flatMap(r => r.map(v => Math.round(v / HALF)))];
}

/** rows of a site: [{ v, from, to }] in the frame of the site, only those that are there */
export function unpack(row, x, z) {
  if (row[2]) {
    return gear.unpack([row[0], row[1], row[2] - 1, ...row.slice(3)], x, z);
  }
  const [, , , turn, fruit, notes, look] = row;
  const { pitch } = FRUITS[fruit];
  const long = lengthOf(FRUITS[fruit]);
  const count = (row.length - FIRST) / 2;
  const rows = Array.from({ length: count }, (_, j) => {
    const from = row[FIRST + 2 * j] * HALF - long / 2;
    return { v: (j - (count - 1) / 2) * pitch, from, to: from + row[FIRST + 1 + 2 * j] * HALF };
  }).filter(r => r.to > r.from);
  const wide = count * pitch;
  return {
    kind: 'rows', x, z, yaw: turn * 2 * Math.PI / STEPS, fruit, notes, look, rows, long, wide,
    seed: Math.floor(hash(Math.round(x * 10), Math.round(z * 10), 57) * 1e6),
    r: Math.hypot(long, wide) / 2, k: `rows${Math.round(x * 10)},${Math.round(z * 10)}`,
  };
}

/** Places of the trees of a row along it, the same for every patch of an orchard, so that a row goes on from one to the next */
export function treesOf({ long }, { from, to }, step) {
  const out = [];
  for (let u = -long / 2 + step / 2; u < to; u += step) if (u > from) out.push(u);
  return out;
}
