// Before the health post: scooters of old people at the quick charger, and the bus that comes for check-ups.
// ESTIMATED: sizes: a scooter with four wheels of 1.25 by .62 m, the charger cabinet of 1.35 m, a bus of 7 by 2.05 by 2.7 m, its awning. General forms, no maker.
import { hash, tint } from '../../nature/kit.js';
import { DARK, GLASS, INK, LAYER, STEEL, WHITE, board, face, field, prism, rim, sideField, wheel } from './forms.js';

const PAINT = [[.68, .14, .14], [.16, .28, .5], [.32, .34, .36], [.5, .16, .26]];

/** +z is the way it drives */
export function scooter(h) {
  const { far, near, seed } = h;
  const col = PAINT[seed % PAINT.length];
  // floor between the wheels, the hood over the motor behind and the shield in front
  near.box(0, .17, .02, .5, .09, 1.2, DARK, { bottom: true });
  prism(far, [[-.14, .26], [-.2, .5], [-.6, .46], [-.66, .24]], -.27, .27, col);
  prism(far, [[.64, .26], [.62, .42], [.44, .6], [.36, .26]], -.23, .23, col);
  for (const x of [-.25, .25]) {
    for (const z of [-.4, .44]) wheel(near, x, z, .15, .1, 6);
    rim(near, x, -.4, .15, .1, .5, [.75, .76, .75]);
    near.bar([x * .1, 1.01, .28], [x * 1.05, .99, .2], .022, .022, 4, DARK, 1);
  }
  far.box(0, .5, -.3, .46, .1, .42, DARK, { bottom: true });
  far.box(0, .58, -.54, .44, .5, .09, DARK, { bottom: true });
  near.bar([0, .4, .48], [0, 1.02, .28], .04, .035, 5, tint(STEEL, .8), 1);
  for (const x of [-.27, .27]) near.box(x, .7, -.32, .05, .05, .34, DARK, { bottom: true });
  // basket in front, sometimes a bag of medicine or shopping in it
  near.box(0, .62, .56, .36, .22, .22, [.5, .52, .52], { bottom: true, taper: 1.12, top: hash(seed, 1, 81) < .5 ? [.86, .86, .82] : DARK });
  near.box(0, .9, .42, .12, .1, .06, [.95, .93, .82], { bottom: true });
  near.quad([-.1, .3, -.62 - LAYER], [-.1, .4, -.62 - LAYER], [.1, .4, -.62 - LAYER], [.1, .3, -.62 - LAYER], [.8, .12, .1]);
  // many fly a small flag so that drivers see them
  if (hash(seed, 2, 81) < .5) {
    near.bar([.22, .5, -.6], [.22, 1.62, -.62], .014, .01, 3, WHITE);
    for (const side of [1, -1]) face(near, [[.22, 1.6, -.62], [.22, 1.4, -.62], [.22, 1.5, -.86]], [.95, .5, .1], [side, 0, 0]);
  }
  h.solid(0, 0, .42, 1);
}

export function charger(h) {
  const { far, near } = h;
  far.box(0, -h.drop, 0, .56, .1 + h.drop, .5, [.64, .63, .6]);
  far.box(0, .1, 0, .46, 1.25, .34, [.88, .89, .88]);
  far.box(0, 1.35, .05, .56, .06, .5, [.16, .4, .6], { bottom: true });
  const z = .17 + LAYER;
  field(near, 0, .95, z, .36, .3, [.16, .4, .6]);
  near.mark(0, .6);
  field(near, 0, 1.02, z + LAYER, .2, .14, [.5, .8, .6]);
  near.mark();
  // two cables hang in loops at the sides
  for (const x of [-.26, .26]) near.bar([x, .85, .05], [x * 1.12, .42, .1], .02, .02, 4, DARK).bar([x * 1.12, .42, .1], [x, .72, .16], .02, .02, 4, DARK, 1);
  h.text('급속충전기', 0, z, .2, .7, .085, INK);
  h.solid(0, 0, .3, 1.4);
}

/** Its right side with the door looks to -x: the awning, the table and the chairs are there */
export function healthBus(h) {
  const { far, near, drop } = h;
  const [w, l] = [1.02, 3.5];
  const band = [.2, .52, .66];
  prism(far, [[l, .35], [l, 1.3], [l - .35, 2.62], [-l + .1, 2.7], [-l, 2.4], [-l, .35]], -w, w, WHITE);
  for (const e of [-1, 1]) {
    const x = e * (w + LAYER);
    sideField(far, x, .5, 0, 6.7, .3, band);
    sideField(near, x, 1.45, .1, 5.2, .72, GLASS);
    for (let k = -2; k < 2; k++) sideField(near, x + e * LAYER, 1.45, k * 1.04 + .62, .1, .72, WHITE);
    for (const z of [2.2, -2.1]) {
      wheel(far, e * .86, z, .4, .26, 8);
      rim(near, e * .9, z, .4, .26, .5, [.76, .77, .76]);
    }
    near.box(e * 1.12, 1.6, l + .02, .14, .4, .08, DARK, { bottom: true });
    near.box(e * .74, .62, l + .01, .34, .18, .08, [.94, .93, .86], { bottom: true });
    // 'on this side' is -x for the door, the other side carries the words alone
    h.text('이동 건강검진', e * (w + LAYER * 2), -.2, 1.3, 1.08, .28, band, e * Math.PI / 2);
  }
  const slope = t => l - .35 * t + LAYER;
  face(near, [[-.9, 1.36, slope(.05)], [.9, 1.36, slope(.05)], [.84, 2.4, slope(.83)], [-.84, 2.4, slope(.83)]], GLASS, [0, .2, 1]);
  // door, step, awning on two legs
  sideField(near, -w - LAYER * 2, .5, 2.75, .7, 1.75, tint(GLASS, 1.3));
  near.box(-w - .22, -drop, 2.75, .36, .2 + drop, .6, STEEL);
  for (const [up, c] of [[1, [.9, .6, .2]], [-1, [.6, .4, .16]]]) {
    const y = up > 0 ? 0 : -LAYER;
    face(far, [[-w, 2.45 + y, -1.6], [-w, 2.45 + y, 1.6], [-w - 1.4, 2.15 + y, 1.6], [-w - 1.4, 2.15 + y, -1.6]], c, [0, up, 0]);
  }
  for (const z of [-1.55, 1.55]) near.bar([-w - 1.38, -drop, z], [-w - 1.38, 2.13, z], .025, .025, 4, STEEL);
  near.box(-w - .8, .68, -.6, .6, .04, 1.3, [.92, .92, .9], { bottom: true });
  for (const z of [-1.1, -.1]) near.box(-w - .8, -drop, z, .05, .68 + drop, .05, STEEL);
  for (const z of [.6, 1.1]) near.box(-w - .75, .4, z, .4, .05, .4, [.26, .42, .62], { bottom: true }).box(-w - .95, .42, z, .04, .42, .4, [.26, .42, .62], { bottom: true }).bar([-w - .75, -drop, z], [-w - .75, .4, z], .03, .03, 4, STEEL);
  board(near, 0, .4, l + .04, .5, .12, .04, WHITE);
  for (const z of [-2.8, -1.4, 0, 1.4, 2.8]) h.solid(0, z, 1, 2.6);
}
