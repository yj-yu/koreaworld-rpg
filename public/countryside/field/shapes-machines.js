// Farm machines left at the edge of a field: a riding rice transplanter for six rows and a head feeding combine on tracks. General forms, no maker.
// Metres, +z is the way they drive. Sizes within the usual range of such machines (3.1 by 2.2 m and 4.6 by 2 m). ESTIMATED: all details and colours.
import { tint } from '../../nature/kit.js';
import { DARK, GLASS, RUBBER, STEEL, panel, wheel } from './parts.js';

const PAINT = [[.68, .15, .1], [.8, .4, .09], [.17, .37, .24], [.2, .34, .52]];
const paint = seed => PAINT[seed % PAINT.length];
const YOUNG = [.42, .62, .2];
const PLASTIC = [.8, .8, .77];

export function transplanter(far, near, seed, loaded) {
  const c = paint(seed);
  for (const e of [-1, 1]) {
    wheel(far, e * .62, .33, .95, .33, .1, 9);
    wheel(far, e * .68, .45, -.2, .45, .12, 10);
    wheel(near, e * .62, .33, .95, .2, .125, 8, PLASTIC);
    wheel(near, e * .68, .45, -.2, .28, .145, 8, PLASTIC);
  }
  far.box(0, .42, .35, .42, .16, 1.9, DARK, { bottom: true });
  far.box(0, .58, .95, .56, .5, .95, c, { taper: .86, bottom: true });
  far.box(0, .56, 0, 1.15, .07, 1.05, tint(PLASTIC, .8), { bottom: true });
  far.box(0, .63, -.3, .5, .32, .4, tint(c, .8));
  far.box(0, .95, -.3, .48, .1, .44, DARK, { bottom: true });
  far.box(0, 1.05, -.5, .46, .36, .08, DARK, { bottom: true });
  near.bar([0, 1.05, .55], [0, 1.3, .32], .025, .025, 5, DARK);
  near.bar([0, 1.29, .32], [0, 1.32, .29], .19, .19, 9, DARK, 2);
  // the seedling table leans from behind the seat down to the planting claws
  const w = 1.02;
  const top = [1.5, -.72];
  const low = [.5, -1.42];
  const table = loaded ? YOUNG : PLASTIC;
  far.quad([w, low[0], low[1]], [-w, low[0], low[1]], [-w, top[0], top[1]], [w, top[0], top[1]], table);
  far.quad([-w, low[0] - .06, low[1] + .05], [w, low[0] - .06, low[1] + .05], [w, top[0] - .06, top[1] + .05], [-w, top[0] - .06, top[1] + .05], tint(PLASTIC, .7));
  far.box(0, .1, -1.1, 1.75, .1, .75, tint(PLASTIC, .9), { bottom: true }); // floats
  for (let k = 0; k < 7; k++) {
    const x = (k / 3 - 1) * w;
    near.bar([x, low[0] + .03, low[1] - .02], [x, top[0] + .03, top[1] - .02], .018, .018, 3, tint(PLASTIC, .85)); // between the rows
    if (k < 6) near.box(x + w / 6, .22, -1.52, .07, .32, .16, DARK, { bottom: true });
  }
  far.box(0, .3, -1.42, 1.9, .1, .1, STEEL, { bottom: true });
  // racks for spare mats on both sides of the bonnet
  for (const e of [-1, 1]) {
    near.bar([e * .5, .55, 1.0], [e * .86, 1.25, 1.0], .02, .02, 4, STEEL);
    for (const y of [.86, 1.2]) near.box(e * .86, y, 1.0, .32, .05, .62, loaded ? YOUNG : PLASTIC, { bottom: true });
  }
}

export function combine(far, near, seed) {
  const c = paint(seed);
  for (const e of [-1, 1]) {
    const x = e * .58;
    far.box(x, .04, -.35, .42, .46, 1.75, RUBBER);
    for (const z of [-1.22, .52]) far.bar([x - .21, .27, z], [x + .21, .27, z], .23, .23, 8, RUBBER, 2);
    for (const z of [-.9, -.35, .2]) wheel(near, x, .2, z, .13, .44, 7, STEEL);
  }
  far.box(0, .5, -.4, 1.75, .22, 2.9, DARK, { bottom: true });
  far.box(-.36, .72, -.75, 1.06, 1.1, 2.15, c); // thresher
  far.box(.55, .72, -1.05, .74, 1.4, 1.5, tint(c, 1.12), { taper: .94 }); // grain tank
  far.box(.46, .72, .5, .92, .45, 1.2, c); // under the driver
  far.box(.46, 1.17, .5, .9, .98, 1.12, GLASS, { taper: .94 });
  far.box(.46, 2.15, .47, 1.0, .1, 1.26, tint(PLASTIC, 1.05), { bottom: true });
  far.box(-.42, .45, .9, .88, .62, 1.0, tint(c, .86), { bottom: true }); // the chain that carries the stalks in
  far.box(0, .2, 1.55, 1.85, .42, .4, tint(c, .92), { bottom: true });
  // the unloading spout rests across the back
  far.bar([.72, 1.9, -1.55], [.72, 2.32, -1.55], .12, .12, 6, tint(PLASTIC, .95));
  far.bar([.72, 2.28, -1.55], [-.75, 2.36, .3], .1, .1, 6, tint(PLASTIC, .95), 2);
  // dividers part the rows
  for (let k = 0; k < 6; k++) {
    const x = (k / 2.5 - 1) * .86;
    far.bar([x, .4, 1.7], [x, .1, 2.45], .08, .015, 4, k % 5 ? STEEL : [.83, .66, .12]);
    if (k < 5) near.bar([x + .17, .62, 1.55], [x + .17, .28, 2.15], .035, .02, 4, DARK);
  }
  panel(near, 0, 1.79, 0, .24, 1.7, .1, [.83, .66, .12]);
  for (const x of [.2, .72]) near.box(x, 2.02, 1.06, .16, .1, .08, [.92, .9, .8], { bottom: true }); // working lights
  panel(near, 1, .95, -.5, .8, .06, .3, DARK);
  for (const y of [1.0, 1.3, 1.6]) panel(near, 3, .93, -.75, y, 1.6, .05, tint(c, .6)); // louvres
  panel(near, 2, 1.865, -.36, .8, .9, .7, tint(c, .55)); // straw comes out here
  near.bar([-.7, 1.8, -.2], [-.7, 2.12, -.2], .04, .04, 6, DARK, 1); // exhaust
}
