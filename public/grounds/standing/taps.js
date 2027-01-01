// Drinking water and hydrants: the pedestal of a park, the spring on a hill with its trough and ladles, the red hydrant above the ground. ESTIMATED: forms and sizes; a
// hydrant above the ground has two hose couplings of 65 mm (소방시설 설치 및 관리에 관한 법률), about 0.75 m up to its cap.
import { hash, tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { blockRect, level } from '../stand.js';
import { BLUE, CONCRETE, DARK, GRANITE, RED, STEEL, WATER, WHITE, WOOD, pick } from './colours.js';

export function* tap(site, f, out) {
  const { high, look } = site;
  const { far, near, high: ground, drop } = level(f, out, .3);
  const colour = pick([GRANITE, STEEL, [.5, .42, .36]], look);
  far.box(0, -drop, 0, .7, drop + .05, .9, CONCRETE);
  far.box(0, .05, 0, .34, high - .2, .34, colour, { taper: .85 });
  far.bar([0, high - .16, 0], [0, high, 0], .16, .27, 8, tint(colour, 1.08));
  far.bar([0, high - .02, 0], [0, high - .015, 0], .25, .25, 8, tint(STEEL, .8), 1);
  yield;
  near.bar([0, high - .02, -.14], [0, high + .12, -.1], .015, .015, 5, STEEL);
  near.bar([0, high + .12, -.1], [0, high + .13, -.02], .015, .012, 5, STEEL, 1);
  near.box(0, .55, .17, .16, .16, .01, BLUE, { bottom: true });
  near.box(0, .02, .38, .34, .035, .2, DARK); // drain
  f.solid(out, 0, 0, .28, high);
}

export function* spring(site, f, out) {
  const { look } = site;
  const { far, near, high: ground, drop } = level(f, out, .9, .6);
  const n = 8;
  for (let i = 0; i < n; i++) { // stones behind and beside the trough
    const h = k => hash(i, look, 30 + k);
    const u = (i / (n - 1) - .5) * 1.9;
    far.rock(u, -.1, -.35 - .12 * h(1), .22 + .08 * h(2), .3 + .22 * h(3), .2, tint(GRANITE, .72 + .25 * h(4)), { seed: i + look, sides: 5, rows: 2 });
  }
  yield;
  far.box(0, -drop, .12, 1.1, drop + .42, .55, GRANITE, { top: tint(GRANITE, .8) });
  near.quad([-.46, .425, .33], [.46, .425, .33], [.46, .425, -.09], [-.46, .425, -.09], WATER);
  far.bar([0, .72, -.35], [0, .66, .02], .035, .035, 5, STEEL);
  near.mark(0, .03).bar([0, .425, .05], [0, .65, .03], .02, .012, 4, [.8, .87, .9]).mark();
  yield;
  // ladles on a rack, and the board with the test of the water
  strip(near, [-.95, 1, -.2], [-.55, 1, -.2], .02, [0, 1, 0], WOOD);
  for (const u of [-.95, -.55]) near.bar([u, -.1, -.2], [u, 1.05, -.2], .02, .02, 4, WOOD);
  for (const [i, u] of [-.85, -.75, -.65].entries()) near.bar([u, .78, -.17], [u, .86, -.17], .04, .05, 6, pick([[.75, .3, .25], [.3, .5, .65], [.8, .7, .3]], i), 1);
  far.bar([.95, -drop, -.15], [.95, 1.5, -.15], .035, .035, 4, WOOD);
  far.box(.95, 1.1, -.12, .5, .4, .03, WHITE, { bottom: true });
  for (let i = 0; i < 4; i++) near.box(.95, 1.17 + i * .07, -.1, .38, .02, .006, [.4, .42, .44], { bottom: true });
  blockRect(f, out, 0, 0, 1.8, .9, ground + .7);
}

export function* hydrant(site, f, out) {
  const { high } = site;
  const { far, near, drop } = level(f, out, .2);
  far.bar([0, -drop, 0], [0, high * .85, 0], .1, .095, 7, RED);
  far.bar([0, high * .85, 0], [0, high, 0], .13, .06, 7, tint(RED, .9), 1);
  for (const e of [-1, 1]) far.bar([e * .08, high * .6, 0], [e * .21, high * .6, 0], .055, .06, 6, tint(RED, .85), 1);
  yield;
  near.bar([0, high, 0], [0, high + .05, 0], .025, .025, 5, DARK, 1);
  near.bar([0, .02, 0], [0, .06, 0], .15, .15, 7, tint(RED, .75), 1);
  for (const e of [-1, 1]) near.bar([e * .21, high * .6, 0], [e * .23, high * .6, 0], .065, .065, 6, [.7, .6, .3], 1);
  f.solid(out, 0, 0, .18, high);
}
