// Monument to the war dead of the county or to the First of March movement: steps, a tapering stone, low chains, clipped junipers, and wreaths round the day of remembrance.
// It bears its general name only. ESTIMATED: form and size, 4.4 m high on two steps, as they stand in many counties.
import { hash, tint } from '../../nature/kit.js';
import { textDown } from '../village/forms.js';
import { LAYER, STEEL, WHITE, face, field } from './forms.js';

const GRANITE = [.72, .71, .68];

export function monument(h, { words }) {
  const { far, near, drop } = h;
  far.box(0, -drop - .1, 0, 3, .35 + drop, 2.6, tint(GRANITE, .88), { top: GRANITE });
  far.box(0, .25, 0, 2.1, .25, 1.8, tint(GRANITE, .92), { top: GRANITE });
  far.box(0, .5, 0, 1.15, .7, 1, tint(GRANITE, .8), { taper: .94 });
  // tapering shaft with a pointed head; the letters need an upright front, which a dark tablet gives
  far.box(0, 1.2, 0, .8, 2.75, .7, GRANITE, { taper: .8 });
  far.box(0, 3.95, 0, .64, .45, .56, tint(GRANITE, 1.05), { taper: .06 });
  near.box(0, 1.35, .37, .42, 2.35, .1, [.2, .2, .21], { bottom: true });
  const size = Math.min(.3, 2.2 / words.replace(' ', '').length / 1.12);
  const [x, z] = h.point(0, .42 + LAYER);
  textDown(h.out, words.replace(' ', ''), x, z, Math.sin(h.yaw), Math.cos(h.yaw), h.y + 3.62, size, WHITE);
  // altar stone with the bowl for incense
  far.box(0, .25, 1.02, .8, .42, .36, tint(GRANITE, .95));
  near.bar([0, .67, 1.02], [0, .84, 1.02], .1, .13, 7, [.36, .32, .26], 1);
  field(near, 0, .72, .5 + LAYER, .7, .3, [.3, .3, .31]);
  for (const a of [-1.4, 1.4]) {
    for (const b of [-1.2, 1.2]) near.bar([a, .2, b], [a, .8, b], .06, .05, 5, tint(GRANITE, .9), 1);
    near.bar([a, .72, -1.2], [a, .6, 0], .02, .02, 3, STEEL).bar([a, .6, 0], [a, .72, 1.2], .02, .02, 3, STEEL);
  }
  for (const a of [-.9, 0, .9]) for (const b of [-.7, .5]) h.solid(a, b, .6, .6);
  h.solid(0, 0, .5, 4);
}

/** A juniper clipped to a cone */
export function juniper(h) {
  const { far, near, seed } = h;
  const tall = 1.7 + .5 * hash(seed, 1, 91);
  near.bar([0, -h.drop, 0], [0, .25, 0], .06, .05, 5, [.4, .3, .22]);
  far.bar([0, .15, 0], [0, .6, 0], .38, .5, 8, [.2, .33, .2], 2).bar([0, .6, 0], [0, tall, 0], .5, .05, 8, [.24, .38, .22], 1);
  h.solid(0, 0, .4, tall);
}

/** Wreath of white and yellow chrysanthemums on a stand, with two ribbons */
export function wreath(h) {
  const { far, near, seed } = h;
  const y = 1.05;
  near.bar([-.28, -h.drop, -.02], [0, 1.4, -.12], .02, .02, 3, STEEL).bar([.28, -h.drop, -.02], [0, 1.4, -.12], .02, .02, 3, STEEL).bar([0, -h.drop, -.45], [0, 1.4, -.12], .02, .02, 3, STEEL);
  far.bar([0, y, -.1], [0, y, .02], .4, .36, 10, [.24, .42, .2], 2);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    const r = i % 2 ? .3 : .19;
    const [x, v] = [Math.cos(a) * r, y + Math.sin(a) * r];
    near.box(x, v - .05, .05, .1, .1, .05, i % 2 ? [.95, .94, .9] : [.95, .8, .2], { bottom: true, taper: .8, yaw: hash(seed, i, 92) });
  }
  for (const e of [-1, 1]) face(near, [[e * .06, y - .1, .1], [e * .16, y - .1, .1], [e * .24, .3, .12], [e * .12, .3, .12]], [.94, .93, .9], [0, 0, 1]);
}
