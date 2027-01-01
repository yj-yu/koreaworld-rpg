// Zebra, eland and Bactrian camel. Shoulder heights: zebra 1.3 m, eland 1.55 m, camel 1.8 m without its humps. ESTIMATED: all other measures.
import { COAT, DARK, EXTRA, HEAD, NECK, TAIL, UNDER } from '../loft.js';
import { BEASTS } from '../beasts.js';

export const PLAINS = {
  // a small horse with a standing mane and a cow's tail
  zebra: {
    ...BEASTS.horse,
    trunk: [[-.74, .88, 1.14, .13], [-.54, .7, 1.28, .25], [-.02, .62, 1.22, .29], [.42, .62, 1.3, .21]],
    neck: { joint: [.98, .42], low: { y: 1.18, z: .66, w: .1, h: .2, a: .8 }, poll: { y: 1.48, z: .94, w: .07, h: .11, a: .5 } },
    front: { x: .13, z: .38, top: .76, knee: .43, w: [.08, .045, .05] },
    hind: { x: .14, z: -.54, top: .82, knee: .49, w: [.12, .05, .05], hock: -.07 },
    extras(m) {
      m.pair([[.03, 1.57, .94], [.085, 1.57, .95], [.065, 1.73, .93]], HEAD, COAT);
      m.flat([[0, 1.3, .42], [0, 1.44, .5], [0, 1.68, .86], [0, 1.52, .86]], NECK, EXTRA, [1, .5, 0]);
      m.flat([[-.03, 1.1, -.74], [.03, 1.1, -.74], [.02, .72, -.82], [-.02, .72, -.82]], TAIL, COAT, [0, .4, -1]);
      m.flat([[-.045, .74, -.82], [.045, .74, -.82], [0, .42, -.82]], TAIL, DARK, [0, .4, -1]);
    },
  },

  // an ox among the antelopes: dewlap and long twisted horns, laid back
  eland: {
    trunk: [[-.86, 1.08, 1.34, .12], [-.66, .78, 1.42, .25], [0, .66, 1.42, .32], [.52, .66, 1.55, .24]],
    neck: { joint: [1.14, .52], low: { y: 1.3, z: .82, w: .12, h: .26, a: .7 }, poll: { y: 1.62, z: 1.1, w: .075, h: .11, a: .45 } },
    head: { angle: -.75, length: .46, brow: [.09, .11], cheek: [.075, .1, .5], nose: [.05, .055], tip: DARK },
    front: { x: .14, z: .45, top: .82, knee: .46, w: [.085, .048, .055] },
    hind: { x: .15, z: -.62, top: .9, knee: .54, w: [.12, .05, .055], hock: -.08 },
    hoof: DARK,
    extras(m) {
      m.pair([[.07, 1.68, 1.08], [.24, 1.68, 1.02], [.09, 1.6, 1.1]], HEAD, COAT);
      m.pair([[.03, 1.7, 1.12], [.075, 1.7, 1.08], [.15, 2.12, .84]], HEAD, EXTRA, [.6, .6, 1]);
      m.flat([[0, 1.2, 1], [0, 1.05, .9], [0, .72, .68], [0, 1.0, .6]], NECK, UNDER, [1, 0, 0]);
      m.flat([[-.03, 1.3, -.86], [.03, 1.3, -.86], [.02, .72, -.92], [-.02, .72, -.92]], TAIL, COAT, [0, .4, -1]);
      m.flat([[-.04, .74, -.92], [.04, .74, -.92], [0, .52, -.92]], TAIL, DARK, [0, .4, -1]);
    },
  },

  // two humps, and a neck that hangs and rises again
  camel: {
    trunk: [[-.9, 1.2, 1.5, .14], [-.68, .95, 1.74, .28], [0, .88, 1.74, .34], [.58, .92, 1.8, .26]],
    neck: { joint: [1.35, .58], low: { y: 1.36, z: 1.02, w: .12, h: .22, a: .5 }, poll: { y: 1.98, z: 1.5, w: .08, h: .13, a: .7 } },
    head: { angle: -.2, length: .48, brow: [.095, .12], cheek: [.085, .1, .5], nose: [.06, .07], tip: UNDER },
    front: { x: .17, z: .5, top: 1.05, knee: .56, w: [.1, .055, .085] },
    hind: { x: .17, z: -.62, top: 1.12, knee: .62, w: [.13, .055, .08], hock: -.09 },
    hoof: DARK,
    extras(m) {
      for (const z of [-.36, .34]) {
        m.tube(3, [{ y: 1.62, z, w: .2, h: .26, a: Math.PI / 2, c: EXTRA }, { y: 2.12, z: z + .02, w: .05, h: .08, a: Math.PI / 2, c: EXTRA }], [false, false]);
      }
      m.flat([[-.13, 2.14, 1.42], [.13, 2.14, 1.42], [0, 1.98, 1.5]], HEAD, EXTRA, [0, .6, .8]); // a tuft of hair from ear to ear
      m.flat([[-.03, 1.42, -.9], [.03, 1.42, -.9], [0, .92, -.96]], TAIL, DARK, [0, .4, -1]);
    },
  },
};
