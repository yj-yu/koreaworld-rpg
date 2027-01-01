// Washing and changing: the shower house, the post with taps for the feet, changing huts.
// ESTIMATED: all sizes. A shower house is a container of 6 by 2.4 m, a hut 1.1 m square.
import { tint } from '../../nature/kit.js';
import { BLUE, CONCRETE, DARK, STEEL, WHITE, oneOf } from './colours.js';

const SHELL = [[.86, .88, .87], [.62, .76, .82], [.84, .8, .7]];
const HUT = [[.2, .5, .66], [.9, .62, .2], [.78, .3, .26]];

/** open: the doors stand open and the lamps are on; else the shutters are down */
export function showers(h, { seed, open }) {
  const { far, near } = h;
  const col = oneOf(SHELL, seed, 1);
  far.box(0, -.3, -.2, 6.6, .42, 3.4, CONCRETE);
  far.box(0, .12, -.4, 6, 2.45, 2.4, col, { top: tint(col, .8) });
  far.box(0, 2.57, -.2, 6.4, .1, 3.1, tint(col, .7), { bottom: true });
  for (const [x, word] of [[-1.7, '남자 샤워장'], [1.7, '여자 샤워장']]) {
    near.quad([x - .45, .14, .82], [x + .45, .14, .82], [x + .45, 2.1, .82], [x - .45, 2.1, .82], open ? DARK : tint(col, .62));
    h.text(word, x, .84, .62, 2.2, .2, BLUE);
    if (open) near.mark(0, .9).box(x, 2.44, .95, .5, .05, .1, [1, .96, .85], { bottom: true }).mark();
  }
  near.box(0, .12, .9, .8, 1.1, .12, WHITE);
  h.solid(-1.6, -.4, 1.7, 2.6);
  h.solid(1.6, -.4, 1.7, 2.6);
}

/** Four taps round a low post in a round basin; dry and wrapped up in winter */
export function footTaps(h, { wrapped }) {
  const { far, near } = h;
  far.bar([0, -.2, 0], [0, .1, 0], 1.1, 1.05, 10, CONCRETE, 1);
  far.bar([0, .1, 0], [0, 1.05, 0], .12, .1, 6, wrapped ? [.75, .72, .62] : STEEL, 1);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .4;
    const p = r => [Math.cos(a) * r, .55, Math.sin(a) * r];
    if (!wrapped) near.bar(p(.08), p(.3), .018, .018, 4, STEEL).bar(p(.29), [p(.29)[0], .45, p(.29)[2]], .016, .016, 3, STEEL);
  }
  if (wrapped) near.bar([0, .3, 0], [0, .9, 0], .17, .15, 6, TAPE, 2);
  h.solid(0, 0, .3, 1);
}
const TAPE = [.34, .4, .44];

/** Three huts in a row, each with a curtain or a door */
export function huts(h, { seed }) {
  const { far, near } = h;
  for (let i = -1; i < 2; i++) {
    const col = HUT[(seed + i + 3) % HUT.length];
    const x = i * 1.3;
    far.box(x, -.05, 0, 1.1, 2.05, 1.1, col, { top: tint(col, .75) });
    far.quad([x - .62, 2, .62], [x + .62, 2, .62], [x + .62, 2.25, -.62], [x - .62, 2.25, -.62], WHITE);
    near.quad([x - .36, .1, .57], [x + .36, .1, .57], [x + .36, 1.75, .57], [x - .36, 1.75, .57], tint(col, 1.35));
    for (let k = 0; k < 3; k++) near.box(x, 1.4 + k * .1, .58, .4, .03, .02, tint(col, .6));
  }
  h.text('탈의실', 0, .58, .4, 1.8, .16, WHITE);
  h.solid(0, 0, 1.6, 2.1);
}
