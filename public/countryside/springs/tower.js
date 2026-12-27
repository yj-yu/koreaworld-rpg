// The sign tower at the road: the mark of a bath on a lit box, the word under it, and plates with what there is.
//   ESTIMATED: height (9.4 m), form and colours. The words are general ones, not the name of a house.
import { hash, tint } from '../../nature/kit.js';
import { frame } from '../hill/frame.js';
import { LAYER, STEEL, WHITE, field, post } from '../town/forms.js';
import { textDown } from '../village/forms.js';
import { bathMark } from './mark.js';

const RED = [.8, .14, .12];
const GROUND = [[.13, .3, .46], [.5, .16, .14], [.16, .36, .3]];
const CREAM = [.95, .93, .86];
const [WIDE, DEEP] = [1.7, .42];

export function* buildTower(site, env, out) {
  const f = frame(site, env);
  const { far, near } = out;
  const col = GROUND[site.seed % GROUND.length];
  const drop = f.ground(0, 0) - Math.min(f.ground(-.7, 0), f.ground(.7, 0), f.ground(0, .5), f.ground(0, -.5));
  f.put(far, 0, 0);
  for (const e of [-1, 1]) post(far, e * .6, 0, 9.2, .13, drop, STEEL, 6);
  far.box(0, 3.4, 0, WIDE, 3.6, DEEP, col, { bottom: true });
  far.mark(0, .35).box(0, 7.1, 0, WIDE + .5, 2.2, DEEP + .1, CREAM, { bottom: true }).mark();
  far.box(0, 9.3, 0, WIDE + .7, .12, DEEP + .3, tint(col, .8), { bottom: true });
  f.solid(out, 0, 0, .75, 9);
  yield;
  const [s, c] = [Math.sin(site.yaw), Math.cos(site.yaw)];
  const y = f.ground(0, 0);
  for (const turn of [0, Math.PI]) {
    const e = turn ? -1 : 1;
    f.put(far, 0, 0, turn).mark(0, .25);
    bathMark(far, 0, 8.2, DEEP / 2 + .05 + LAYER, 1.75, RED);
    far.mark();
    const [x, z] = f.world(0, e * (DEEP / 2 + LAYER));
    textDown(out, '온천', x, z, s * e, c * e, y + 6.7, 1.15, WHITE);
    // two plates between the posts
    ['대중탕', '가족탕'].forEach((word, i) => {
      if (i && hash(site.seed, 5) < .35) return;
      const low = 2.72 - i * .58;
      f.put(near, 0, 0, turn).box(0, low, 0, 1.5, .5, .1, CREAM, { bottom: true });
      const [a, b] = f.world(0, e * (.05 + LAYER));
      out.text(word, a, b, s * e, c * e, .6, y + low + .09, .32, col);
    });
  }
  f.put(near, 0, 0).box(0, -drop - .15, 0, 2, .45 + drop, .9, [.62, .6, .57]);
  field(near, 0, .1, .45 + LAYER, 1.8, .06, tint(STEEL, .7));
  yield;
}
