// Wolf, leopard and Eurasian lynx: long bodies on lean legs. The jaguar is a heavier leopard.
// Shoulder heights: grey wolf .75 m, leopard .65 m, lynx .6 m (the usual figures of zoos). ESTIMATED: all other measures.
import { COAT, DARK, EXTRA, HEAD, NECK, TAIL, UNDER } from '../loft.js';

const ears = (m, y, z, w, h, c) => m.pair([[w * .35, y, z], [w, y - .02, z - .01], [w * .8, y + h, z - .01]], HEAD, c, [.2, .3, 1]);

const LEOPARD = {
  trunk: [[-.62, .46, .62, .07], [-.46, .34, .68, .12], [0, .31, .64, .13], [.4, .3, .69, .12]],
  neck: { joint: [.56, .38], low: { y: .57, z: .55, w: .085, h: .12, a: .4 }, poll: { y: .7, z: .69, w: .08, h: .09, a: .2 } },
  head: { angle: -.32, length: .25, brow: [.085, .09], cheek: [.075, .08, .5], nose: [.05, .05], tip: UNDER },
  front: { x: .085, z: .33, top: .44, knee: .22, w: [.065, .04, .055] },
  hind: { x: .09, z: -.42, top: .47, knee: .23, w: [.09, .04, .05], hock: -.06 },
  hoof: COAT,
  extras(m) {
    ears(m, .77, .68, .085, .055, DARK);
    m.flat([[-.03, .6, -.62], [.03, .6, -.62], [.025, .18, -.74], [-.025, .18, -.74]], TAIL, COAT, [0, .5, -1]);
    m.flat([[-.025, .18, -.74], [.025, .18, -.74], [0, .22, -.88]], TAIL, DARK, [0, 1, -.3]);
  },
};

export const HUNTERS = {
  leopard: LEOPARD,

  // a short tail, high hips, tufts on the ears and a ruff
  lynx: {
    trunk: [[-.42, .44, .6, .07], [-.31, .33, .66, .11], [0, .31, .6, .12], [.28, .3, .62, .11]],
    neck: { joint: [.54, .26], low: { y: .55, z: .4, w: .08, h: .11, a: .5 }, poll: { y: .67, z: .52, w: .08, h: .09, a: .2 } },
    head: { angle: -.3, length: .19, brow: [.08, .085], cheek: [.07, .075, .5], nose: [.04, .045], tip: UNDER },
    front: { x: .08, z: .23, top: .42, knee: .22, w: [.055, .035, .05] },
    hind: { x: .085, z: -.28, top: .47, knee: .24, w: [.08, .036, .05], hock: -.06 },
    hoof: COAT,
    extras(m) {
      ears(m, .74, .51, .085, .12, DARK);
      m.pair([[.075, .67, .53], [.12, .56, .53], [.06, .55, .57]], HEAD, EXTRA, [1, 0, .3]);
      m.flat([[-.03, .58, -.42], [.03, .58, -.42], [0, .44, -.5]], TAIL, DARK, [0, .4, -1]);
    },
  },

  wolf: {
    trunk: [[-.52, .52, .7, .08], [-.4, .44, .74, .12], [0, .4, .73, .14], [.34, .37, .77, .13]],
    neck: { joint: [.65, .32], low: { y: .7, z: .47, w: .12, h: .15, a: .5 }, poll: { y: .84, z: .6, w: .085, h: .095, a: .3 } },
    head: { angle: -.25, length: .3, brow: [.09, .095], cheek: [.05, .055, .62], nose: [.03, .035], tip: DARK },
    front: { x: .08, z: .28, top: .5, knee: .27, w: [.06, .03, .035] },
    hind: { x: .09, z: -.38, top: .54, knee: .28, w: [.08, .03, .035], hock: -.07 },
    hoof: UNDER,
    extras(m) {
      ears(m, .92, .58, .08, .11, COAT);
      m.flat([[-.04, .68, -.52], [.04, .68, -.52], [.06, .42, -.64], [-.06, .42, -.64]], TAIL, COAT, [0, .5, -1]);
      m.flat([[-.06, .42, -.64], [.06, .42, -.64], [0, .2, -.66]], TAIL, DARK, [0, .3, -1]);
      m.flat([[0, .77, .2], [0, .86, .42], [0, .74, .5]], NECK, EXTRA, [.6, 1, 0]); // dark saddle over the shoulders
    },
  },

  // Japanese macaque: thick fur, a bare red face, almost no tail; it walks on all fours
  macaque: {
    trunk: [[-.27, .3, .45, .07], [-.18, .24, .5, .11], [.02, .22, .51, .12], [.18, .24, .52, .1]],
    neck: { joint: [.45, .17], low: { y: .5, z: .24, w: .08, h: .08, a: .6 }, poll: { y: .58, z: .3, w: .075, h: .075, a: .3 } },
    head: { angle: -.35, length: .13, brow: [.07, .075], cheek: [.05, .055, .6], nose: [.03, .035], tip: EXTRA },
    front: { x: .075, z: .15, top: .34, knee: .18, w: [.045, .03, .035] },
    hind: { x: .085, z: -.17, top: .34, knee: .19, w: [.065, .032, .035], hock: .03 },
    hoof: DARK,
    extras(m) {
      m.flat([[-.045, .6, .4], [.045, .6, .4], [.03, .51, .43], [-.03, .51, .43]], HEAD, EXTRA, [0, .2, 1]); // face
      m.flat([[-.05, .42, -.28], [.05, .42, -.28], [0, .32, -.28]], TAIL, EXTRA, [0, .2, -1]);
    },
  },
};
