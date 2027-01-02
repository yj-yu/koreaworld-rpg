// The board at the fence where people stop: the name on the pen, the zoo under it, and on the weekday the zoo is closed a red plate that says so.
import { GREY_STEEL, LETTERS, PLATE, RED_PLATE, SOFT_LETTERS } from './colours.js';
import { isClosed } from './hours.js';

const { atan2, min } = Math;
const OFF = .95; // metres in front of the fence, clear of what stops walkers there
const CLOSED = '오늘 휴원';

export function* buildBoard(site, env, out) {
  const { nx, nz, name, zoo } = site;
  const [x, z] = [site.x + nx * OFF, site.z + nz * OFF];
  if (!env.free(x, z, .25)) return;
  const y = env.H(x, z);
  const wide = min(1.8, .7 + name.length * .17);
  const [far, near] = [out.far, out.near].map(S => S.at(x, y, z, atan2(nx, nz)));
  for (const s of [-1, 1]) far.box(s * (wide / 2 - .1), -.3, 0, .06, 1.95, .06, GREY_STEEL);
  far.box(0, .95, .02, wide, .62, .07, PLATE, { bottom: true });
  yield;
  near.box(0, 1.57, .02, wide + .06, .05, .11, GREY_STEEL, { bottom: true }).box(0, .91, .02, wide + .06, .05, .11, GREY_STEEL, { bottom: true });
  const face = .1;
  const line = (text, foot, size, col) => out.text(text, x + nx * face, z + nz * face, nx, nz, min(wide / 2 - .08, text.length * size * .55), y + foot, size, col);
  line(name, 1.22, .25, LETTERS);
  line(zoo.ko, 1.03, .12, SOFT_LETTERS);
  if (isClosed(zoo, env.dayMs)) {
    far.box(0, .6, .03, .8, .24, .05, RED_PLATE, { bottom: true });
    line(CLOSED, .65, .14, LETTERS);
  }
  out.solid(x, z, .3, y + 1.6);
}
