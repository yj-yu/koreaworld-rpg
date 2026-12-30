// Pieces that many stalls are made of. All of them are drawn in the frame of a stall: x along the counter, +z towards the customers, y up from the ground, metres.
//   h: { far, near, seed, drop, solid(x, z, r, top), text(...) }, see index.js. Far parts are what shows from the road, a stall may have about sixty triangles of them.
// ESTIMATED: all sizes and colours, from what is usual: folding tables of 1.8 by .6 m, crates of .5 by .35 m, awnings of 3 by 2 m.
import { hash, tint } from '../../nature/kit.js';
import { LAYER, face } from '../../countryside/village/forms.js';

export { LAYER, face };
export const STEEL = [.68, .7, .71];
export const WOOD = [.58, .45, .3];
export const CARD = [.74, .6, .42];
export const FOAM = [.93, .94, .93];
export const RED_TUB = [.72, .2, .16];
export const COUNTER = { w: 2.5, d: .8, h: .72 };

export const varied = (col, a, b, k = .2) => tint(col, 1 - k / 2 + k * hash(a, b, 17));
export const pick = (list, seed) => list[seed % list.length];

/** Table with a cloth that hangs down in front */
export function counter(h, col, { w = COUNTER.w, d = COUNTER.d, high = COUNTER.h, x = 0, z = .1 } = {}) {
  const top = high;
  const { far, near } = h;
  far.box(x, top - .05, z, w, .05, d, col, { bottom: true });
  face(far, [[x - w / 2, .22, z + d / 2], [x + w / 2, .22, z + d / 2], [x + w / 2, top, z + d / 2], [x - w / 2, top, z + d / 2]], tint(col, .85), [0, 0, 1]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) near.bar([x + a * (w / 2 - .08), -h.drop, z + b * (d / 2 - .08)], [x + a * (w / 2 - .08), top - .05, z + b * (d / 2 - .08)], .018, .018, 3, STEEL);
  h.solid(x - w / 4, z, d / 2, top);
  h.solid(x + w / 4, z, d / 2, top);
  return top;
}

/** Sheet on the ground, its corners held by stones */
export function sheet(h, col, w = 2.4, d = 1.5, z = 0) {
  const { far, near, seed, drop } = h;
  far.box(0, -drop, z, w, drop + .02, d, col);
  for (const [a, b] of [[-1, -1], [1, 1]]) near.rock(a * (w / 2 - .06), .02, z + b * (d / 2 - .06), .07, .05, .06, [.5, .49, .46], { seed: seed + a, sides: 5, rows: 1 });
}

/** Crate with its foot at y, full to the brim with something of this colour */
export function crate(S, x, y, z, { w = .5, d = .36, high = .18, col = CARD, top = col, yaw = 0 } = {}) {
  S.box(x, y, z, w, high, d, col, { top, yaw });
}

/** Round basket or tub, wider at the top, r at the brim */
export function tub(S, x, y, z, r, high, col, fill, sides = 8) {
  S.bar([x, y, z], [x, y + high, z], r * .78, r, sides, col);
  const at = i => [x + Math.cos(i / sides * 2 * Math.PI) * r * .96, y + high * .86, z + Math.sin(i / sides * 2 * Math.PI) * r * .96];
  for (let i = 1; i < sides - 1; i++) S.tri(at(0), at(i + 1), at(i), fill);
}

/** A heap: low cone with a rough edge */
export function heap(S, x, y, z, r, high, col, seed, sides = 7) {
  const at = i => {
    const a = i % sides / sides * 2 * Math.PI;
    const k = r * (.88 + .2 * hash(seed, i % sides, 23));
    return [x + Math.cos(a) * k, y, z + Math.sin(a) * k];
  };
  for (let i = 0; i < sides; i++) S.tri(at(i + 1), at(i), [x, y + high, z], varied(col, seed, i));
}

/** Tuft of leaves that stand up from a point */
export function tuft(S, x, y, z, high, wide, col, seed, n = 4) {
  for (let i = 0; i < n; i++) S.blade(x, y, z, high * (.8 + .4 * hash(seed, i, 24)), wide, i * 2.4 + seed, high * .35, varied(col, seed, i, .35));
}

/** Leaves tied into a bundle that lies on its side, its stalks towards the customers */
export function bundle(S, x, y, z, long, r, leaf, stalk, seed) {
  const turn = (hash(seed, 1, 25) - .5) * .5;
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const at = t => [x + s * t, y + r, z + c * t];
  S.bar(at(-long / 2), at(.05), r * 1.25, r * .8, 5, varied(leaf, seed, 2));
  S.bar(at(.05), at(long / 2), r * .8, r * .6, 5, varied(stalk, seed, 3), 1);
}

/** Sack that stands open, its brim rolled down */
export function sack(h, x, z, fill, { r = .2, high = .42, col = [.86, .82, .72] } = {}) {
  const { far, near, seed } = h;
  far.bar([x, -h.drop, z], [x, high, z], r * 1.05, r, 5, col, 1);
  near.bar([x, high - .05, z], [x, high + .03, z], r * 1.16, r * 1.1, 7, tint(col, 1.08));
  heap(near, x, high, z, r * 1.02, .09, fill, seed + Math.round(x * 10));
}

/** Gas bottle with its valve */
export function gas(h, x, z) {
  const { near } = h;
  near.bar([x, -h.drop, z], [x, .62, z], .16, .16, 7, [.5, .54, .56], 1);
  near.bar([x, .62, z], [x, .74, z], .06, .06, 5, [.62, .3, .1], 1);
  h.solid(x, z, .18, .7);
}

/** Piece of cardboard with name and price, leaning over the goods. words: at most nine letters */
export function tag(h, words, x, y, z) {
  const { near } = h;
  const [w, high] = [.36, .2];
  near.bar([x, y - .16, z - .02], [x, y, z - .02], .01, .01, 3, WOOD);
  near.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + high, z], [x - w / 2, y + high, z], CARD);
  h.text(words, x, z + LAYER / 3, w / 2 - .02, y + .06, .1, [.12, .1, .3]);
}

/** 3000 as it is written on such a card: 3천원, 15000: 1만5천원 */
export function priceWords(won) {
  if (won % 1000) return `${won}원`;
  const [ten, one] = [Math.floor(won / 10000), won % 10000 / 1000];
  return `${ten ? ten + '만' : ''}${one ? one + '천' : ''}원`;
}
