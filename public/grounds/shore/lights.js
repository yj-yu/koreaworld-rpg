// The lights at the ends of breakwaters. South Korea lies in region B of the IALA buoyage: who comes in from the sea has the red light on the right (starboard) and
// the green one on the left (port). In Korea the tower with the red light is painted red, the one with the green light white (list of the lights of Korea:
// ibiblio.org/lighthouse/krbuss.htm). Of 234 at national fishing harbours 79 % are round, 17 % have eight sides, 84 % are of concrete; they are 4.8 to 21 m high, most of them
// 10 m, and are seen for 5 miles (doi.org/10.5394/KINPR.2021.45.6.306). They flash, every 5 s as a rule; the shared mesh can only glow, so here they burn steadily.
//   ESTIMATED: which breakwater has one (scripts/lib/grounds/shore/heads.mjs) and the form of each.
import { tint } from '../../nature/kit.js';
import { handrail, ladder, lathe } from '../masts/round.js';
import { CONCRETE, DARK, STEEL } from '../standing/colours.js';

export const WHITE = 0; // bit 0 of the look
export const RED = 1;
const PAINT = [[.88, .88, .86], [.7, .13, .1]];
const LAMP = [[.25, 1, .45], [1, .2, .14]];
const HIGH = [8, 9, 10, 10, 10, 11, 10, 12]; // metres to the top of the dome
const HEAD = 2.5; // metres of the gallery, lantern and dome

export function* light(site, out) {
  const red = site.look & 1;
  const form = site.look >> 1;
  const high = HIGH[form % HIGH.length];
  const [far, near] = [out.far.at(site.x, site.top, site.z, site.yaw), out.near.at(site.x, site.top, site.z, site.yaw)];
  const colour = PAINT[red];
  const sides = form % 6 === 5 ? 8 : 12;
  const neck = high - HEAD;
  const [foot, top] = form % 4 === 1 ? [1.15, 1.15] : [1.45, .95];
  lathe(far, [[2.1, -.6], [2.1, .4], [foot, .4]], sides, tint(CONCRETE, .95));
  lathe(far, [[foot, .4], [top, neck]], sides, colour);
  // gallery, lantern and dome
  lathe(far, [[top, neck - .35], [top + .55, neck], [top + .55, neck + .14], [.62, neck + .14]], sides, tint(colour, .93));
  far.mark(0, 1);
  lathe(far, [[.55, neck + .14], [.55, neck + 1.35]], 8, LAMP[red]);
  far.mark();
  lathe(far, [[.72, neck + 1.35], [.45, neck + 1.75], [.001, neck + 2]], 8, colour);
  far.bar([0, neck + 1.95, 0], [0, high, 0], .03, .02, 4, STEEL);
  yield;
  const r = top + .5;
  handrail(near, Array.from({ length: 10 }, (_, i) => [r * Math.cos(i * Math.PI / 5), neck + .14, r * Math.sin(i * Math.PI / 5)]), colour, { closed: true, high: 1 });
  // the bars of the lantern, the door towards the land, the rungs beside it
  for (let i = 0; i < 4; i++) {
    const t = Math.PI / 4 + i * Math.PI / 2;
    near.bar([.57 * Math.cos(t), neck + .14, .57 * Math.sin(t)], [.57 * Math.cos(t), neck + 1.35, .57 * Math.sin(t)], .025, .025, 3, colour);
  }
  near.box(0, .42, -foot + .02, .8, 1.9, .16, tint(DARK, 1.4));
  ladder(near, foot + .06, 2, neck, STEEL);
  out.solid(site.x, site.z, 1.6, site.top + high);
}
