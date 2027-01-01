// Public toilets of parks, trails and villages, and portable cabins. Size MEASURED where the map has the outline. ESTIMATED: walls, roof and doors; heights of 2.6 to 3 m.
// The way in for men is on the left with a blue sign, for women on the right with a red one, a wide door for wheelchairs between them.
import { tint } from '../../nature/kit.js';
import { longRoof } from '../../countryside/village/roofs.js';
import { strip } from '../barriers/lay.js';
import { blockRect, level } from '../stand.js';
import { BLUE, CONCRETE, DARK, GLASS, INK, RED, STEEL, WHITE, WOOD, pick } from './colours.js';

const WALLS = [[.7, .66, .58], [.57, .4, .33], [.74, .73, .69], [.6, .52, .42], [.62, .66, .64]];
const TILE = [[.25, .26, .28], [.42, .27, .22], [.28, .36, .33]];
const WOODEN = tint(WOOD, .8);

/** A flat field on the front, one side to the other of x, from y0 to y1 */
const field = (S, x, w, y0, y1, z, colour) => S.quad([x - w / 2, y0, z], [x + w / 2, y0, z], [x + w / 2, y1, z], [x - w / 2, y1, z], colour);

function* roof({ far, near }, w, d, high, look) {
  const form = look % 4;
  if (form === 0) { // flat, jutting out over the doors
    far.box(0, high, .25, w + .7, .22, d + 1.1, [.36, .37, .37], { bottom: true, top: [.5, .51, .5] });
  } else if (form === 3) { // one slope to the back
    const [a, b, y] = [w / 2 + .35, d / 2 + .5, high];
    const colour = [.38, .42, .44];
    far.quad([-a, y + .75, b], [a, y + .75, b], [a, y + .12, -b], [-a, y + .12, -b], colour).quad([-a, y, -b], [a, y, -b], [a, y + .62, b], [-a, y + .62, b], tint(colour, .7));
    far.quad([-a, y + .62, b], [a, y + .62, b], [a, y + .75, b], [-a, y + .75, b], colour).quad([a, y, -b], [-a, y, -b], [-a, y + .12, -b], [a, y + .12, -b], colour);
    for (const e of [-1, 1]) {
      const P = [[e * a, y, -b], [e * a, y + .62, b], [e * a, y + .75, b], [e * a, y + .12, -b]];
      far.quad(...(e > 0 ? [P[1], P[0], P[3], P[2]] : P), colour);
      const wall = [[e * w / 2, y, -d / 2], [e * w / 2, y, d / 2], [e * w / 2, y + .55, d / 2]];
      far.tri(...(e > 0 ? [wall[1], wall[0], wall[2]] : wall), WOODEN);
    }
    field(far, 0, w, y, y + .55, d / 2, GLASS);
  } else {
    // the ridge runs along the longer side
    const [hw, hd] = [w / 2 + .45, d / 2 + .5];
    yield* longRoof(far, near, { hw, hd, y: high, rise: .35 + hd * .42, kind: form === 1 ? 'gable' : 'hipgable', col: pick(TILE, look >> 2), wood: WOODEN });
  }
}

export function* toilet(site, f, out) {
  const { wide: w, deep: d, high, look } = site;
  const at = level(f, out, w / 2, d / 2);
  const { far, near, drop, high: ground } = at;
  const wall = pick(WALLS, look);
  far.box(0, -drop, .3, w + .3, drop + .1, d + .9, CONCRETE);
  far.box(0, .1, 0, w, high - .1, d, wall);
  far.box(0, .1, 0, w + .03, .5, d + .03, tint(wall, .7));
  blockRect(f, out, 0, 0, w, d, ground + high);
  yield;
  yield* roof(at, w, d, high, look);
  yield;
  const front = d / 2 + .03;
  const doors = w > 3.6 ? [-w * .33, w * .33] : [-w * .25, w * .25];
  const door = Math.min(.95, w * .3);
  doors.forEach((x, i) => {
    field(far, x, door, .1, 2.15, front, tint(DARK, .8));
    field(far, x, door + .1, 2.2, 2.45, front, i ? RED : BLUE);
    // a man and a woman: head and body, or a skirt
    near.box(x, 2.23, front + .01, i ? .13 : .08, .12, .006, WHITE, { taper: i ? .4 : 1, bottom: true });
    near.box(x, 2.365, front + .01, .055, .055, .006, WHITE, { bottom: true });
  });
  if (w > 5) {
    field(far, 0, 1.1, .1, 2.15, front, [.66, .67, .66]);
    strip(near, [.42, .95, front + .03], [.42, 1.25, front + .03], .02, [1, 0, 0], STEEL);
  }
  // high windows, lit at night
  for (const e of [-1, 1]) {
    const n = Math.max(1, Math.floor((e > 0 ? 0 : w) / 1.6));
    if (e < 0) for (let i = 0; i < n; i++) {
      const x = ((i + .5) / n - .5) * w;
      near.mark(0, .3).quad([x + .35, 1.8, -d / 2 - .03], [x - .35, 1.8, -d / 2 - .03], [x - .35, 2.25, -d / 2 - .03], [x + .35, 2.25, -d / 2 - .03], GLASS).mark();
    }
    const x = e * (w / 2 + .03);
    const P = [[x, 1.8, .4], [x, 1.8, -.4], [x, 2.25, -.4], [x, 2.25, .4]];
    near.mark(0, .3).quad(...(e > 0 ? P : [P[1], P[0], P[3], P[2]]), GLASS).mark();
  }
  near.mark(0, .6).box(0, 2.5, front + .05, .3, .08, .1, WHITE, { bottom: true }).mark();
  const [x, z] = f.world(0, front + .012);
  if (w > 3) out.text('화장실', x, z, Math.sin(site.yaw), Math.cos(site.yaw), Math.min(.6, w * .12), ground + (w > 5 ? 2.2 : 1.7), .26, w > 5 || look % 5 === 2 || look % 5 === 0 ? INK : WHITE);
}

export function* cabin(site, f, out) {
  const { wide: w, deep: d, high, look } = site;
  const { far, near, drop, high: ground } = level(f, out, w / 2, d / 2);
  const colour = pick([[.36, .5, .58], [.4, .52, .42], [.74, .75, .72], [.6, .55, .46]], look);
  far.box(0, -drop, 0, w + .1, drop + .14, d + .1, DARK);
  far.box(0, .14, 0, w, high - .3, d, colour);
  far.box(0, high - .16, 0, w + .08, .16, d + .08, tint(colour, 1.15), { taper: .85, bottom: true });
  far.bar([w * .32, high - .1, -d * .32], [w * .32, high + .35, -d * .32], .05, .05, 5, DARK, 1);
  yield;
  const z = d / 2 + .02;
  field(near, 0, w * .72, .2, high - .3, z, tint(colour, .85));
  field(near, w * .22, .08, 1.1, 1.3, z + .01, WHITE);
  field(near, 0, w * .4, high - .55, high - .42, z + .01, DARK);
  blockRect(f, out, 0, 0, w, d, ground + high);
}
