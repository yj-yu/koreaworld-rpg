// Long legged birds: an oriental stork or a crane, and by its size and coat an ostrich too. Like the hens they walk on two legs.
// Heights: stork 1.1 m, red crowned crane 1.4 m, ostrich 2.3 m (the usual figures of zoos). ESTIMATED: all other measures.
import { COAT, DARK, EXTRA, HEAD, LEG_FL, LEG_FR, NECK, TAIL, UNDER, model } from '../loft.js';

function legs(m) {
  for (const [s, part] of [[1, LEG_FL], [-1, LEG_FR]]) {
    m.flat([[s * .05, .56, .03], [s * .05, .56, -.03], [s * .05, 0, -.018], [s * .05, 0, .018]], part, EXTRA, [s, .4, 0]);
    m.flat([[s * .05 - .02, .56, 0], [s * .05 + .02, .56, 0], [s * .05 + .013, 0, 0], [s * .05 - .013, 0, 0]], part, EXTRA, [0, .4, 1]);
    m.flat([[s * .05 - .05, .005, .02], [s * .05 + .05, .005, .02], [s * .05, .005, .1]], part, EXTRA);
  }
}

/** Body, neck and bill are one tube; the wings lie on the back with their black feathers behind */
export function wader() {
  const m = model();
  m.tube(6, [
    { z: -.27, y: .66, w: .05, h: .05 }, { z: -.08, y: .66, w: .11, h: .12 }, { z: .12, y: .7, w: .1, h: .11, a: .5 },
    { z: .22, y: .84, w: .042, h: .045, a: 1.1, part: NECK }, { z: .25, y: 1.02, w: .03, h: .032, a: 1.3, part: NECK }, { z: .28, y: 1.1, w: .034, h: .036, a: .5, part: HEAD }], [true, true]);
  m.tube(3, [{ z: .29, y: 1.11, w: .022, h: .026, part: HEAD, c: DARK }, { z: .5, y: 1.07, w: .004, h: .005, part: HEAD, c: DARK }], [false, false]);
  m.pair([[.035, 1.13, .28], [.036, 1.13, .32], [.036, 1.1, .3]], HEAD, EXTRA, [1, .2, 0]); // bare skin round the eye
  m.pair([[.112, .74, .08], [.12, .62, .02], [.03, .62, -.4], [.02, .72, -.3]], TAIL, [COAT, COAT, DARK, DARK], [1, .5, 0]);
  m.flat([[-.09, .75, -.05], [.09, .75, -.05], [.03, .68, -.36], [-.03, .68, -.36]], TAIL, [COAT, COAT, UNDER, UNDER]);
  legs(m);
  return m.done();
}

export function farWader() {
  const m = model();
  m.tube(4, [{ z: -.26, y: .66, w: .04, h: .04 }, { z: .1, y: .7, w: .09, h: .1 }], [true, true]);
  m.flat([[0, .8, .1], [0, .7, .18], [0, 1.1, .29], [0, 1.13, .25]], HEAD, COAT, [1, .4, 0]);
  m.flat([[0, 1.12, .28], [0, 1.06, .29], [0, 1.07, .5]], HEAD, DARK, [1, .4, 0]);
  m.flat([[-.08, .74, -.05], [.08, .74, -.05], [0, .66, -.4]], TAIL, DARK);
  for (const [s, part] of [[1, LEG_FL], [-1, LEG_FR]]) m.flat([[s * .05, .58, .03], [s * .05, .58, -.03], [s * .05, 0, .01]], part, EXTRA, [s, .4, 0]);
  return m.done();
}
