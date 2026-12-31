// The two fruit stalls under the parasols at the mouths of Yeongcheon Market: crates in three steps with price cards, from the shared sheets of the
// markets (kit/). Which fruit lies in which crate is an estimate (추정).
import * as Y from './yeongcheon-plan.js';
import { maker } from './kit/build.js';
import { SHEETS } from './yeongcheon-shops.js';
const { chance } = Y, { sin, cos, atan2, floor } = Math;
const CRATE = [[.08, .22, .52], [.62, .07, .05], [.1, .36, .16], [.74, .5, .1]], WOOD = [.3, .19, .1];
const FRUIT = { cold: ['apple', 'tangerine', 'pear', 'persimmon', 'strawberry', 'tangerine', 'apple'], warm: ['apple', 'tangerine', 'pear', 'cucumber', 'potato', 'apple'] };
/** y(s, off): ground */
export function mouths(THREE, material, y, warm) {
  const list = FRUIT[warm ? 'warm' : 'cold'], O = Y.at(Y.LONG), m = maker({ x: O.x, y: y(Y.LONG, 0), z: O.z }, SHEETS);
  for (const [end, x0, z0, seed] of [[1, 2.7, 1.75, 5], [0, -2.8, 1.35, 9]]) {
    const p = Y.at(end ? Y.LONG + .9 : 0), f = end ? p.u : p.u.map(v => -v), yaw = atan2(f[0], f[1]), c = cos(yaw), n = sin(yaw), g = y(end ? Y.LONG : 0, 0), w = 2.2, W = w / 4, r = (i, k = 0) => chance(seed * 3.7 + i, k);
    const pt = (x, up, z) => [p.x + c * (x0 + x) + n * (z0 + z), g + up, p.z - n * (x0 + x) + c * (z0 + z)];
    for (let q = 0; q < 3; q++) { // steps rise towards the seller
      const h = .2 + q * .21, z = -.2 - q * .4; m.box(...pt(0, 0, z), yaw, w, h - .03, .4, WOOD);
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * W, tint = CRATE[floor(r(i + q * 9) * 4)];
        m.box(...pt(x, h - .03, z), yaw, W - .02, .13, .385, tint.map(v => v * .55), { cell: 'crate', all: true, open: true, tint, lit: .1 }); m.tray(list[(i + q * 2) % list.length], ...pt(x, h + .015, z), yaw, { w: W - .05, d: .355, up: .8 + r(i * 5 + q) * .3, tilt: .04 + r(i + q) * .03, lit: .15 });
        if (r(i * 7 + q * 3) > .5) m.card('card' + (1 + floor(r(i + q * 5) * 4)), ...pt(x + (r(i) - .5) * .15, h + .1, z - .13), yaw + (r(q + i) - .5) * .4, { lean: .04, back: true });
      }
    }
    m.card('scale', ...pt(.75, .83, -1.35), yaw, { back: true }).card('sack', ...pt(-1.35, 0, -.4), yaw + .2, { back: true }).card('bags', ...pt(1.15, .95, -.6), yaw, { back: true });
    for (let i = 0; i < 3; i++) m.box(...pt(1.42, i * .3, -.5 + r(i) * .06), yaw, .45, .295, .34, [.4, .27, .15], { cell: 'carton', all: true });
  }
  return m.mesh(THREE, material);
}
