// The entrance of a cattle farm: a frame that sprays lorries, a basin for the tyres under it, the bar and the board that keep visitors out, and lime in winter.
// Source: farms have to have a board that forbids entry, something that stops vehicles, and equipment that disinfects vehicles and visitors (Act on the
//   Prevention of Contagious Animal Diseases, article 17, and its rules, article 20, in the check list for clean farms of Gunsan city, gunsan.go.kr).
// ESTIMATED: all sizes and colours; the words on the board are of the usual kind.
import { tint } from '../../nature/kit.js';
import { CONCRETE, DARK, LAYER, STEEL, footing, pane } from './parts.js';

const RED = [.78, .16, .13];
const WHITE = [.93, .93, .9];

export function* entrance(h, [limed]) {
  const { far, near, drop, floor } = h;
  // basin of 3.4 by 4 m between low kerbs, open to the lorries in front and behind
  footing(far, 0, -.4, 3.8, 4.4, drop, .03, tint(CONCRETE, .9));
  for (const e of [-1, 1]) far.box(e * 1.8, .03, -.4, .2, .22, 4.4, CONCRETE);
  far.mark(1).quad([-1.65, .07, 1.5], [1.65, .07, 1.5], [1.65, .07, -2.3], [-1.65, .07, -2.3], [.3, .42, .42]).mark();
  // spray frame
  for (const e of [-1, 1]) far.bar([e * 2.05, -drop, -.4], [e * 2.05, 4.3, -.4], .07, .07, 5, STEEL);
  far.bar([-2.1, 4.3, -.4], [2.1, 4.3, -.4], .07, .07, 5, STEEL, 2);
  yield;
  for (const e of [-1, 1]) for (const y of [.5, 1.3, 2.1, 2.9, 3.7]) near.bar([e * 2.02, y, -.4], [e * 1.88, y, -.4], .035, .02, 5, [.2, .4, .66], 1);
  for (const x of [-1.2, -.4, .4, 1.2]) near.bar([x, 4.28, -.4], [x, 4.12, -.4], .035, .02, 5, [.2, .4, .66], 1);
  // tank and pump of the disinfectant
  far.bar([-2.4, 0, -1.7], [-2.4, .95, -1.7], .32, .32, 8, [.24, .42, .6], 1);
  near.bar([-2.4, .3, -1.4], [-2.08, .3, -.5], .03, .03, 4, DARK);
  // red and white bar across the way in, raised by hand
  far.box(-2.15, -drop, 2.3, .16, .95 + drop, .16, RED);
  for (let i = 0; i < 6; i++) far.box(-1.75 + i * .7, .82, 2.3, .7, .09, .07, i % 2 ? WHITE : RED, { bottom: true });
  near.box(2.05, -drop, 2.3, .1, .8 + drop, .1, STEEL);
  yield;
  // board
  for (const x of [1.98, 2.62]) near.box(x, -drop, 2.9, .06, 1.9 + drop, .06, STEEL);
  far.box(2.3, 1, 2.95, .84, .95, .05, WHITE, { bottom: true });
  pane(near, 2.3, 1.62, 2.975 + LAYER, .8, .29, RED);
  h.text('출입금지', 2.3, 2.975 + 2 * LAYER, .34, 1.68, .17, WHITE);
  h.text('방역상', 2.3, 2.975 + LAYER, .26, 1.36, .17, DARK);
  h.text('소독 후 출입', 2.3, 2.975 + LAYER, .36, 1.1, .13, DARK);
  if (limed) { // strewn over the way in
    const at = (x, z) => [x, floor(x, z) + .035, z];
    for (const [a, b, k] of [[-1.7, -.5, .97], [-.5, .6, 1], [.6, 1.7, .95]]) {
      far.mark(1).quad(at(a, 3.7 - (k > .96 ? .1 : 0)), at(b, 3.8 * k), at(b, 2.6), at(a, 2.5), tint([.88, .88, .85], k)).mark();
    }
  }
  for (const e of [-1, 1]) h.block(e * 1.95, -.4, .5, 4.4, .3);
  h.block(0, 2.3, 4.4, .2, 1);
}
