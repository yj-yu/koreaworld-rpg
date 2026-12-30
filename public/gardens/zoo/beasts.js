// Shapes of the zoo animals that neither the farms nor Everland have, after the plan of public/countryside/animals/beasts.js.
// Shoulder heights: sika deer .85 m, red deer 1.2 m (the same shape, larger), wolf .75 m, American bison 1.7 m, llama 1.15 m, ostrich 2.4 m to its head (the
// usual figures of zoos). ESTIMATED: all other measures.
import { COAT, DARK, EXTRA, HEAD, LEG_FL, LEG_FR, NECK, TAIL, UNDER, model } from '../../countryside/animals/loft.js';

export const ZOO_BEASTS = {
  // slender, with a white patch behind; stags carry antlers from summer to spring, so the shape has a small pair
  deer: {
    trunk: [[-.55, .58, .8, .09], [-.4, .48, .87, .16], [0, .43, .84, .18], [.36, .45, .86, .13]],
    neck: { joint: [.68, .33], low: { y: .84, z: .5, w: .07, h: .13, a: .95 }, poll: { y: 1.14, z: .68, w: .05, h: .075, a: .5 } },
    head: { angle: -.6, length: .27, brow: [.06, .07], cheek: [.05, .06, .45], nose: [.03, .035], tip: DARK },
    front: { x: .08, z: .3, top: .52, knee: .29, w: [.055, .024, .028] },
    hind: { x: .09, z: -.38, top: .56, knee: .33, w: [.08, .026, .028], hock: -.06 },
    hoof: DARK,
    extras(m) {
      m.pair([[.045, 1.2, .67], [.17, 1.24, .62], [.06, 1.11, .69]], HEAD, COAT);
      m.pair([[.03, 1.2, .67], [.05, 1.2, .65], [.16, 1.5, .52]], HEAD, EXTRA, [.6, .4, 1]);
      m.pair([[.09, 1.34, .59], [.11, 1.38, .58], [.13, 1.46, .76]], HEAD, EXTRA, [.6, .4, 1]);
      m.flat([[-.08, .8, -.56], [.08, .8, -.56], [.05, .6, -.58], [-.05, .6, -.58]], TAIL, UNDER, [0, .3, -1]);
    },
  },

  wolf: {
    trunk: [[-.52, .48, .66, .08], [-.38, .42, .72, .13], [0, .4, .72, .15], [.32, .38, .77, .14]],
    neck: { joint: [.64, .3], low: { y: .68, z: .44, w: .11, h: .15, a: .5 }, poll: { y: .8, z: .56, w: .1, h: .11, a: .25 } },
    head: { angle: -.25, length: .32, brow: [.1, .1], cheek: [.055, .06, .6], nose: [.03, .035], tip: DARK },
    front: { x: .08, z: .28, top: .48, knee: .26, w: [.06, .032, .042] },
    hind: { x: .09, z: -.36, top: .54, knee: .27, w: [.085, .034, .04], hock: -.07 },
    hoof: UNDER,
    extras(m) {
      m.pair([[.03, .88, .56], [.095, .86, .55], [.075, 1, .54]], HEAD, COAT, [.3, .3, 1]);
      m.tube(3, [{ y: .62, z: -.5, w: .035, h: .04, a: -1, part: TAIL }, { y: .42, z: -.62, w: .06, h: .06, a: -1.2, part: TAIL }, { y: .24, z: -.66, w: .015, h: .015, a: -1.4, part: TAIL, c: DARK }], [false, false]);
    },
  },

  // the hump over the shoulders and the head carried low, wool in front, short hair behind
  bison: {
    trunk: [[-1.05, .85, 1.2, .16], [-.75, .62, 1.34, .3], [0, .52, 1.55, .36], [.5, .5, 1.74, .34]],
    neck: { joint: [1.2, .55], low: { y: 1.2, z: .9, w: .26, h: .42, a: -.1 }, poll: { y: 1.14, z: 1.2, w: .2, h: .25, a: -.35 } },
    head: { angle: -.85, length: .52, brow: [.2, .22], cheek: [.14, .17, .5], nose: [.09, .09], c: DARK, tip: DARK },
    front: { x: .19, z: .5, top: .72, knee: .36, w: [.16, .075, .075], c: DARK },
    hind: { x: .17, z: -.75, top: .82, knee: .46, w: [.14, .06, .065], hock: -.07 },
    hoof: DARK,
    extras(m) {
      m.pair([[.17, 1.26, 1.2], [.21, 1.2, 1.22], [.3, 1.48, 1.16]], HEAD, EXTRA, [.6, .6, .6]);
      m.flat([[-.09, .92, 1.42], [.09, .92, 1.42], [0, .62, 1.32]], HEAD, DARK, [0, .2, 1]); // beard
      m.flat([[-.03, 1.18, -1.05], [.03, 1.18, -1.05], [.02, .7, -1.12], [-.02, .7, -1.12]], TAIL, COAT, [0, .3, -1]);
    },
  },

  llama: {
    trunk: [[-.62, .72, 1, .14], [-.45, .6, 1.12, .23], [0, .56, 1.12, .25], [.38, .58, 1.14, .2]],
    neck: { joint: [.92, .4], low: { y: 1.16, z: .5, w: .1, h: .15, a: 1.35 }, poll: { y: 1.62, z: .6, w: .075, h: .09, a: .7 } },
    head: { angle: -.3, length: .29, brow: [.075, .085], cheek: [.06, .07, .5], nose: [.04, .045], tip: UNDER },
    front: { x: .11, z: .32, top: .66, knee: .36, w: [.08, .045, .05] },
    hind: { x: .12, z: -.42, top: .7, knee: .4, w: [.1, .045, .05], hock: -.05 },
    hoof: DARK,
    extras(m) {
      m.pair([[.03, 1.69, .58], [.075, 1.68, .58], [.05, 1.88, .57]], HEAD, COAT, [.3, .3, 1]);
      m.flat([[-.06, 1, -.62], [.06, 1, -.62], [0, .74, -.7]], TAIL, COAT, [0, .4, -1]);
    },
  },
};

/** An ostrich on two long legs: black body, white tail, bare neck */
export function ostrich() {
  const m = model();
  m.tube(6, [
    { y: 1.28, z: -.48, w: .1, h: .12 }, { y: 1.2, z: -.18, w: .27, h: .28 }, { y: 1.22, z: .2, w: .24, h: .25 }, { y: 1.34, z: .42, w: .08, h: .1, a: .8, part: NECK, c: UNDER }], [true, false]);
  m.tube(4, [{ y: 1.32, z: .4, w: .06, h: .07, a: 1.2, part: NECK, c: UNDER }, { y: 1.8, z: .52, w: .035, h: .04, a: 1.4, part: NECK, c: UNDER }, { y: 2.26, z: .56, w: .035, h: .04, a: 1.1, part: HEAD, c: UNDER }], [false, true]);
  m.tube(4, [{ y: 2.3, z: .52, w: .05, h: .055, part: HEAD, c: UNDER }, { y: 2.27, z: .76, w: .02, h: .018, part: HEAD, c: EXTRA }]);
  m.pair([[.05, 1.32, -.4], [.16, 1.2, -.42], [.07, 1.06, -.74], [.02, 1.36, -.7]], TAIL, EXTRA, [.6, .5, -.6]);
  for (const [s, part] of [[1, LEG_FL], [-1, LEG_FR]]) {
    const x = s * .13;
    const at = { a: -Math.PI / 2, part, c: UNDER, x };
    m.tube(4, [{ ...at, y: 1.1, z: 0, w: .09, h: .14 }, { ...at, y: .68, z: .03, w: .045, h: .05 }, { ...at, y: 0, z: -.02, w: .03, h: .035 }], [false, false]);
    m.flat([[x - .05, 0, -.06], [x + .05, 0, -.06], [x, .02, .18]], part, UNDER);
  }
  return m.done();
}

export function farOstrich() {
  const m = model();
  m.tube(4, [{ y: 1.24, z: -.45, w: .16, h: .16 }, { y: 1.2, z: .32, w: .25, h: .24 }]);
  m.tube(3, [{ y: 1.3, z: .36, w: .06, h: .07, a: 1.3, part: NECK, c: UNDER }, { y: 2.3, z: .58, w: .05, h: .06, a: 1.1, part: HEAD, c: UNDER }]);
  m.flat([[0, 1.36, -.4], [0, 1.08, -.44], [0, 1.2, -.72]], TAIL, EXTRA, [1, .4, 0]);
  m.flat([[0, 2.34, .54], [0, 2.22, .56], [0, 2.27, .76]], HEAD, UNDER, [1, .4, 0]);
  for (const [s, part] of [[1, LEG_FL], [-1, LEG_FR]]) m.flat([[s * .13, 1.1, .09], [s * .13, 1.1, -.09], [s * .13, 0, -.04], [s * .13, 0, .04]], part, UNDER, [s, .3, 0]);
  return m.done();
}
