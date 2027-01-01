// Lions, tigers and the spotted hyena: the plan of beasts.js with long low bodies, thick paws and blunt heads.
// Shoulder heights: lion 1.2 m and lioness 1.05 m, Siberian tiger 1.0 m, spotted hyena .82 m (the usual figures of zoos). ESTIMATED: all other measures.
import { COAT, DARK, EXTRA, HEAD, NECK, TAIL, UNDER } from '../loft.js';

/** A thin tail that hangs to `end` metres above the ground, with a tuft or a dark tip */
function tail(m, [z, y], end, tuft) {
  m.flat([[-.035, y, z], [.035, y, z], [.03, end + .12, z - .22], [-.03, end + .12, z - .22]], TAIL, COAT, [0, .4, -1]);
  m.flat([[-tuft, end + .14, z - .22], [tuft, end + .14, z - .22], [0, end, z - .2]], TAIL, DARK, [0, .3, -1]);
}

const ears = (m, y, z, w, h, c = COAT) => m.pair([[w * .45, y, z], [w, y - .02, z - .01], [w * .85, y + h, z - .02]], HEAD, c, [.2, .3, 1]);

const LIONESS = {
  trunk: [[-.82, .66, .88, .1], [-.62, .48, .97, .17], [0, .46, .94, .18], [.52, .42, 1.04, .17]],
  neck: { joint: [.84, .5], low: { y: .84, z: .74, w: .12, h: .17, a: .35 }, poll: { y: 1, z: .94, w: .11, h: .13, a: .2 } },
  head: { angle: -.35, length: .36, brow: [.12, .13], cheek: [.1, .115, .5], nose: [.075, .075], tip: UNDER },
  front: { x: .12, z: .44, top: .62, knee: .32, w: [.09, .055, .08] },
  hind: { x: .13, z: -.56, top: .68, knee: .33, w: [.12, .055, .075], hock: -.08 },
  hoof: COAT,
  extras(m) {
    ears(m, 1.1, .92, .13, .09);
    tail(m, [-.82, .84], .22, .05);
  },
};

export const CATS = {
  lioness: LIONESS,

  lion: {
    ...LIONESS,
    trunk: [[-.88, .74, .98, .11], [-.6, .53, 1.08, .19], [.55, .46, 1.2, .21]],
    neck: { joint: [.94, .54], low: { y: .95, z: .78, w: .15, h: .2, a: .35 }, poll: { y: 1.12, z: 1.0, w: .12, h: .14, a: .2 } },
    front: { x: .13, z: .46, top: .7, knee: .36, w: [.1, .06, .085] },
    hind: { x: .14, z: -.6, top: .76, knee: .37, w: [.13, .06, .08], hock: -.09 },
    extras(m) {
      // the mane: a wide ruff round the face, longer below, that runs back over the shoulders; its triangles are saved in the straight back
      m.tube(6, [
        { y: .98, z: .46, w: .15, h: .22, a: .3, part: NECK, c: EXTRA }, { y: 1.08, z: .98, w: .27, h: .3, a: .25, part: NECK, c: EXTRA }], [false, true]);
      ears(m, 1.27, 1.0, .14, .07);
      tail(m, [-.88, .93], .26, .06);
    },
  },

  tiger: {
    trunk: [[-.9, .62, .84, .1], [-.68, .44, .95, .19], [0, .42, .92, .2], [.56, .4, 1, .19]],
    neck: { joint: [.8, .54], low: { y: .8, z: .78, w: .14, h: .18, a: .3 }, poll: { y: .93, z: .98, w: .13, h: .14, a: .15 } },
    head: { angle: -.32, length: .36, brow: [.135, .14], cheek: [.125, .125, .5], nose: [.08, .08], tip: UNDER },
    front: { x: .13, z: .46, top: .6, knee: .3, w: [.1, .065, .09] },
    hind: { x: .14, z: -.6, top: .66, knee: .32, w: [.13, .06, .08], hock: -.08 },
    hoof: COAT,
    extras(m) {
      ears(m, 1.05, .96, .14, .08, DARK);
      m.pair([[.13, .95, .98], [.17, .84, 1.02], [.1, .8, 1.06]], HEAD, UNDER, [1, 0, .3]); // whiskers of the cheeks
      tail(m, [-.9, .8], .16, .04);
    },
  },

  // high in front, falling away to the hips
  hyena: {
    trunk: [[-.52, .46, .62, .08], [-.4, .38, .68, .13], [0, .4, .76, .15], [.36, .4, .83, .14]],
    neck: { joint: [.7, .33], low: { y: .74, z: .5, w: .1, h: .14, a: .7 }, poll: { y: .9, z: .66, w: .09, h: .1, a: .35 } },
    head: { angle: -.35, length: .29, brow: [.095, .1], cheek: [.075, .085, .5], nose: [.05, .055], tip: DARK, c: COAT },
    front: { x: .1, z: .3, top: .52, knee: .28, w: [.07, .04, .05] },
    hind: { x: .1, z: -.36, top: .5, knee: .26, w: [.09, .04, .045], hock: -.06 },
    hoof: DARK,
    extras(m) {
      m.pair([[.045, .98, .64], [.1, .96, .63], [.09, 1.07, .62]], HEAD, DARK, [.2, .3, 1]);
      m.flat([[0, .82, .3], [0, .93, .5], [0, .8, .56]], NECK, EXTRA, [.6, 1, 0]); // the crest
      m.flat([[-.04, .6, -.52], [.04, .6, -.52], [0, .34, -.58]], TAIL, DARK, [0, .3, -1]);
    },
  },
};
