// A plot of lotus grown for its root: leaves on the water in May, a closed roof of leaves at chest height from June, flowers in July and August, brown bent stalks from
//   November. From September the plots are dug one after the other: a jet of water loosens the mud, and what is dug lies bare until spring.
// ESTIMATED: size of a plot, heights. Muan grows a white flowered kind, Daegu a pink one (nongsaro.go.kr 207254).
import { hash, mix, tint } from '../../nature/kit.js';
import { MUD, STRAW, banks, basin, rough } from './parts.js';

const LEAF = [.25, .45, .2];
const PALE = [.42, .58, .32];
const YELLOW = [.66, .58, .24];
const BROWN = [.4, .28, .17];
const WATER = [.3, .34, .29];
const PINK = [.9, .55, .68];
const WHITE = [.95, .93, .86];
const { PI, cos, sin } = Math;

/** A leaf like a shallow dish on its stalk, seen from both sides */
function dish(S, x, y, z, r, col, turn, tip) {
  const rim = Array.from({ length: 5 }, (_, i) => {
    const a = turn + i * 2 * PI / 5;
    return [x + r * cos(a), y + r * (.28 + tip * sin(a - turn)), z - r * sin(a)];
  });
  for (let i = 0; i < 5; i++) {
    const [a, b] = [rim[i], rim[(i + 1) % 5]];
    S.tri([x, y, z], a, b, tint(col, .94 + .05 * (i % 3))).tri([x, y, z], b, a, tint(col, .72));
  }
}

function flower(S, x, y, z, col, open) {
  S.bar([x, .2, z], [x, y, z], .025, .025, 3, LEAF);
  if (!open) S.bar([x, y - .02, z], [x, y + .2, z], .07, .01, 5, col);
  else for (let i = 0; i < 6; i++) S.blade(x, y, z, .17, .13, i * PI / 3, .14, tint(col, .92 + .08 * (i % 2)));
}

/** A dead stalk, bent over, with the dry leaf hanging from it */
function stalk(S, x, y, z, tall, turn, col) {
  const [s, c] = [sin(turn), cos(turn)];
  S.blade(x, y, z, tall, .07, turn, .12, col);
  const top = [x + s * .12, y + tall, z + c * .12];
  const end = [x + s * .45, y + tall * .55, z + c * .45];
  const side = [end[0] + c * .16, end[1] - .1, end[2] - s * .16];
  S.tri(top, end, side, tint(col, 1.15)).tri(top, side, end, tint(col, .85));
}

export function* lotus(h, { w, d }, { look, dug, green }, env) {
  const { far, near, drop, seed } = h;
  const level = .26;
  const colour = dug === 1 || look === 'stalks' ? mix(WATER, MUD, .35) : WATER;
  basin(far, { w, d, drop, outer: .5, crown: .4, inner: .3, high: .42, floor: .08, level, bank: banks(green), lining: MUD, bed: MUD, water: colour });
  yield;
  const [wide, long] = [w - 2.6, d - 2.6];
  // the digger works from the right to the left: u of the edge
  const edge = wide / 2 - wide * dug;
  if (dug) {
    const x = (edge + wide / 2) / 2;
    far.mark(1);
    rough(far, x, 0, wide / 2 - edge, long, .2, .2, .48, MUD, tint(MUD, 1.3), seed, 3 + 4 * dug, 5);
    far.mark();
    if (dug < 1) for (let k = 0; k < 6; k++) near.bar([edge + .5 + hash(seed, k, 1), .47, (k / 6 - .45) * long], [edge + .9 + hash(seed, k, 1), .5, (k / 6 - .43) * long + .3], .06, .05, 5, [.83, .72, .55], 2); // roots laid out behind him
  }
  yield;
  if (dug === 1 || look === 'water') return;
  const left = edge + wide / 2;
  const place = (k, n) => [-wide / 2 + left * (.04 + .92 * hash(seed, k, n)), (hash(seed, k, n + 1) - .5) * long * .96];
  const share = left / wide;
  if (look === 'floating') {
    for (let k = 0; k < 60; k++) {
      const [x, z] = place(k, 20);
      const r = .16 + .14 * hash(seed, k, 22);
      (k < 24 ? far : near).mark(1).bar([x, level, z], [x, level + .035, z], r, r, 6, tint(PALE, .85 + .3 * hash(seed, k, 23)), 1).mark();
    }
    return;
  }
  if (look === 'stalks') {
    for (let k = 0; k < 150 * share; k++) {
      const [x, z] = place(k, 30);
      stalk(k % 3 ? near : far, x, level - .05, z, .6 + .7 * hash(seed, k, 32), 7 * hash(seed, k, 33), tint(BROWN, .8 + .5 * hash(seed, k, 34)));
      if (k % 30 === 29) yield;
    }
    return;
  }
  const [a, b] = look === 'yellow' ? [YELLOW, mix(LEAF, STRAW, .5)] : [LEAF, tint(LEAF, 1.2)];
  far.mark(0, 0, 1.6);
  rough(far, -wide / 2 + left / 2, 0, left, long, .3, .75, 1.05, tint(a, .75), tint(b, .8), seed, Math.max(2, Math.round(7 * share)), 6);
  for (let k = 0; k < 70 * share; k++) {
    const [x, z] = place(k, 40);
    dish(k < 26 * share ? far : near, x, 1 + .28 * hash(seed, k, 42), z, .34 + .2 * hash(seed, k, 43), mix(a, b, hash(seed, k, 44)), 6 * hash(seed, k, 45), .3 * hash(seed, k, 46));
    if (k % 12 === 11) yield;
  }
  far.mark();
  near.mark(0, 0, 1.6);
  if (look === 'flowers') {
    const white = /무안/.test(env.county?.(h.f.x, h.f.z)?.name || '');
    for (let k = 0; k < 14 * share; k++) flower(near, ...(([x, z]) => [x, 1.35 + .25 * hash(seed, k, 52), z])(place(k, 50)), white ? WHITE : PINK, hash(seed, k, 53) < .7);
  }
  near.mark();
}
