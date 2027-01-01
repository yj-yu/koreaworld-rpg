// Pebble bar at a stream in the hills, where the bank dips into the water: rounded stones of all sizes and a few that people have stacked on each other.
// Cairns of villages and passes are those of public/countryside/village and hill; these are waist high at most and come and go.
// ESTIMATED: which bank, all sizes, two to four stacks.
import { hash, mix, tint } from '../../nature/kit.js';
import { lineAt } from './bank.js';
import { createHand } from './hand.js';
import { sheet } from '../hill/frame.js';

const GRAVEL = [.6, .58, .53];
const TONES = [[.56, .55, .52], [.66, .62, .55], [.44, .45, .46], [.7, .69, .66]];
const HALF = 8;
const { max } = Math;

/** Flat stones, each smaller than the one below it */
function stack(S, seed) {
  let y = -.04;
  const count = 4 + Math.floor(hash(seed, 1) * 3);
  for (let i = 0; i < count; i++) {
    const w = .27 * (1 - i / (count + 1.5)) + .03;
    const h = w * (.34 + .2 * hash(seed, i, 2));
    const [x, z] = [(hash(seed, i, 3) - .5) * w * .4, (hash(seed, i, 4) - .5) * w * .4];
    S.rock(x, y, z, w, h, w * .85, tint(TONES[Math.floor(hash(seed, i, 5) * 4)], .95), { seed: seed + i, rough: .14, sunk: 0, sides: 5, rows: 2, smooth: true });
    y += h * 1.8;
  }
}

export function* pebbles({ bank, seed }, env, out) {
  const hand = createHand(env, out, bank);
  const depth = Math.min(5, -bank.crest);
  if (!hand.clear(0, 0, HALF * .6)) return;
  // the bar lies on the bank as a lens: widest in the middle, its upper edge runs out into the grass
  const lens = u => Math.sqrt(max(0, 1 - (u / HALF) ** 2));
  const us = [-1, -.72, -.36, 0, .36, .72, 1].map(k => k * HALF);
  const lines = us.map(u => lineAt(env, bank, u));
  if (lines.includes(null)) return;
  const across = [-1, -.45, .1, .45].map((t, row) => us.map((u, i) => {
    const w = lens(u) * (row === 0 ? .85 + .3 * hash(seed, i, 6) : 1);
    const v = lines[i] + (t < 0 ? t * depth * w : t * 2);
    return [u, hand.ground(u, v) + (row === 0 || w === 0 ? .02 : .07), v];
  }));
  hand.put(0, 0, 0);
  sheet(out.far, across, (i, j) => tint(i > 1 ? mix(GRAVEL, [.3, .3, .28], .5) : GRAVEL, .9 + .2 * hash(seed + i, j)), { flat: true });
  yield;
  for (let i = 0; i < 40; i++) {
    const u = (hash(seed, i, 7) * 2 - 1) * HALF * .92;
    const v = (lines[Math.round((u / HALF + 1) * 3)] ?? 0) + .5 - (depth + .3) * lens(u) * hash(seed, i, 8);
    const big = i < 7;
    const r = big ? .24 + .22 * hash(seed, i, 9) : .07 + .1 * hash(seed, i, 9);
    hand.put(u, v, hand.ground(u, v) + .05, hash(seed, i, 10) * 6);
    (big ? out.far : out.near).rock(0, 0, 0, r, r * .6, r * .8, TONES[i % 4], { seed: seed + i, rough: .2, sunk: .35, sides: big ? 7 : 5, rows: big ? 2 : 1, smooth: big });
    if (i % 8 === 7) yield;
  }
  const stacks = 2 + Math.floor(hash(seed, 11) * 3);
  for (let i = 0; i < stacks; i++) {
    const u = (i - (stacks - 1) / 2) * 1.7 + .5 * hash(seed, i, 12);
    const v = -1.1 - 1.2 * hash(seed, i, 13);
    hand.put(u, v, hand.ground(u, v) + .06);
    stack(i ? out.near : out.far, seed + 100 + i * 9);
    hand.solid(u, v, .24, hand.ground(u, v) + .8);
  }
}
