// The small fixed things of a yard: the office in a container, flood lights, the weighbridge and the cabin beside it.
// ESTIMATED: all sizes. Site offices are 3 to 6 m long, this one 4.6 m; weighbridge 3 by 7 m, a short one for small lorries; posts of 7 m.
// Lamps and windows only glow, there is no light of their own.
import { DARK, GLASS, LAYER, STEEL, WHITE, CONCRETE, field, post, sideField } from '../town/forms.js';
import { tint } from '../../nature/kit.js';

const PAINT = [[.8, .81, .78], [.44, .56, .62], [.72, .74, .68], [.36, .46, .4]];
const LAMP = [1, .95, .8];

function windowAt(S, x, y, z, w, tall, lit) {
  field(S, x, y - .04, z + LAYER, w + .1, tall + .08, WHITE);
  S.mark(0, lit ? .55 : 0);
  field(S, x, y, z + LAYER * 2, w, tall, lit ? [.72, .74, .66] : GLASS);
  S.mark();
}

/** Container with door, two windows, the outdoor unit of the air conditioner and a step. lit: somebody is in */
export function office(h, { lit }) {
  const { far, near, seed } = h;
  const col = PAINT[seed % PAINT.length];
  const L = 4.6;
  far.box(0, .12, 0, L, 2.45, 2.3, col, { top: tint(col, 1.1) });
  near.box(0, -h.drop, 0, L - .3, .12 + h.drop, 2.1, tint(DARK, 1.2));
  near.box(0, 2.57, 0, L + .12, .06, 2.42, tint(col, .7), { bottom: true });
  field(near, -1.5, .16, 1.15 + LAYER, .85, 2, tint(col, .62));
  windowAt(near, -1.5, 1.3, 1.15 + LAYER, .5, .55, lit);
  windowAt(near, .5, 1.05, 1.15, 1.3, .85, lit);
  near.box(-1.5, -h.drop, 1.4, .9, .16 + h.drop, .42, CONCRETE);
  near.box(1.85, .2, 1.36, .72, .56, .28, WHITE, { bottom: true });
  near.bar([1.95, .48, 1.5], [1.95, .48, 1.54], .2, .2, 8, DARK, 1);
  for (const x of [-1.5, 0, 1.5]) h.solid(x, 0, 1.1, 2.6);
}

/** Post with two flood lights that look into the yard */
export function flood(h) {
  const { far, near } = h;
  post(far, 0, 0, 7, .07, h.drop, STEEL, 5);
  far.box(0, 6.8, .05, 1.3, .08, .08, STEEL, { bottom: true });
  for (const x of [-.45, .45]) {
    far.box(x, 6.45, .16, .44, .34, .14, DARK, { bottom: true });
    far.mark(0, 1);
    field(far, x, 6.49, .23 + LAYER, .36, .26, LAMP);
    far.mark();
  }
  near.box(0, 1.2, .12, .26, .4, .14, [.72, .73, .7], { bottom: true });
  near.box(0, -h.drop - .1, 0, .4, .25 + h.drop, .4, CONCRETE);
  h.solid(0, 0, .15, 7);
}

/** Weighbridge let into the ground, driven over along x. The frame of steel shows, and low kerbs at both sides */
export function weighbridge(h) {
  const { far, near } = h;
  far.box(0, -h.drop - .1, 0, 3, .15 + h.drop, 7, [.4, .42, .43]);
  for (const x of [-1.62, 1.62]) {
    far.box(x, -h.drop - .1, 0, .18, .32 + h.drop, 7, [.86, .7, .14]);
    for (let i = 0; i < 5; i++) near.box(x, .2, -2.8 + i * 1.4, .19, .03, .5, DARK);
    for (const z of [-3.1, 3.1]) h.solid(x, z, .12, .22);
  }
  for (const z of [-2.33, 0, 2.33]) near.box(0, .04, z, 2.9, .025, .06, DARK);
}

/** Cabin of the weighbridge: window towards it, the number in red over the window, a small sign */
export function cabin(h, { lit }) {
  const { far, near } = h;
  far.box(0, .1, 0, 2.2, 2.3, 1.7, [.84, .85, .82], { top: [.5, .52, .54] });
  near.box(0, -h.drop, 0, 2, .1 + h.drop, 1.5, CONCRETE);
  near.box(0, 2.4, .1, 2.5, .08, 2, [.34, .42, .5], { bottom: true });
  windowAt(near, -.2, 1, .85, 1.2, .75, lit);
  sideField(near, 1.1 + LAYER, .15, 0, .75, 1.95, [.5, .54, .56]);
  near.box(.5, 1.95, .95, .95, .32, .1, DARK, { bottom: true });
  if (lit) h.text('0 kg', .5, 1 + LAYER, .36, 2, .2, [.95, .22, .12]);
  h.text('계근대', -.55, .85 + LAYER, .45, 2.02, .26, [.12, .2, .42]);
  h.solid(0, 0, 1.05, 2.4);
}

