// Loading dock along the wall of a hall: a platform as high as the floor of a trailer, a shutter for each place, a canopy, rubber buffers, steps at one end.
//   -v is the wall. By night the open doors are lit from inside. ESTIMATED: all sizes (platform 1.2 m, doors 3 by 3 m every 4.2 m).
import { hash, tint } from '../../nature/kit.js';
import { panel } from '../../countryside/field/parts.js';
import { CONCRETE, DARK, LAMP, PANELS, RUBBER, STEEL, YELLOW, pick } from './colours.js';
import { BAY } from './format.js';

const [HIGH, DEEP, BACK] = [1.2, 1.7, -.9];

export function* dock(h, { bays, on }) {
  const { far, near, drop, seed } = h;
  const long = bays * BAY;
  const sheet = pick(PANELS, seed, 1);
  far.box(0, -drop, BACK + DEEP / 2, long, drop + HIGH, DEEP, CONCRETE, { top: tint(CONCRETE, .85) });
  far.box(0, 4.75, BACK + 1.5, long + .3, .18, 3, tint(sheet, .8), { bottom: true });
  yield;
  for (let i = 0; i < bays; i++) {
    const u = (i - (bays - 1) / 2) * BAY;
    const open = on && hash(seed, i, 78) < .45;
    far.mark(0, open ? .5 : 0);
    panel(far, 0, BACK + .06, u, HIGH, 3, 3, open ? [.62, .6, .5] : tint(sheet, 1.05));
    far.mark();
    if (!open) for (let k = 1; k < 7; k++) panel(near, 0, BACK + .1, u, HIGH + k * .42, 3, .035, tint(sheet, .75));
    for (const e of [-1, 1]) {
      near.box(u + e * 1.62, HIGH, BACK + .12, .22, 3.1, .2, DARK, { bottom: true });       // seal round the door
      near.box(u + e * 1.05, HIGH - .55, BACK + DEEP + .08, .28, .5, .16, RUBBER, { bottom: true });
    }
    near.box(u, HIGH, BACK + 1, 2, .03, 1.3, tint(STEEL, .8));                              // the plate that bridges the gap
    near.box(u, 4.4, BACK + 1.9, .5, .1, .3, tint(DARK, 1.6), { bottom: true });
    far.mark(0, on ? .9 : 0);
    far.quad([u - .22, 4.42, BACK + 1.76], [u + .22, 4.42, BACK + 1.76], [u + .22, 4.42, BACK + 2.04], [u - .22, 4.42, BACK + 2.04], on ? LAMP : tint(DARK, 2));
    far.mark();
  }
  yield;
  near.box(0, HIGH - .02, BACK + DEEP - .06, long, .05, .14, YELLOW);
  for (let k = 0; k < 4; k++) near.box(long / 2 + .15 + k * .28, -drop, BACK + .6, .3, drop + HIGH - (k + 1) * .24, .9, tint(CONCRETE, .92));
  for (const e of [-1, 1]) near.bar([e * long / 2, 4.75, BACK + 2.9], [e * long / 2, 5.7, BACK + .1], .035, .035, 4, STEEL);
  h.block(0, BACK + DEEP / 2, long, DEEP, HIGH + 1);
}
