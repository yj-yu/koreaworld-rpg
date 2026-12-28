// The big plant eaters of Lost Valley and the bears of Safari World.
// Shoulder heights: Asian elephant 2.6 m, white rhinoceros 1.75 m, giraffe 2.9 m (4.6 m to the horns), brown bear 1.1 m, Asian black bear .75 m by its size in species.
// ESTIMATED: all other measures, by the usual proportions of the kinds.
import { COAT, DARK, EXTRA, HEAD, NECK, TAIL, UNDER } from '../loft.js';

const strap = (m, z, top, end, w) => {
  m.flat([[-w, top, z], [w, top, z], [w * .7, end, z - .1], [-w * .7, end, z - .1]], TAIL, COAT, [0, .3, -1]);
  m.flat([[-w * 1.5, end + .05, z - .1], [w * 1.5, end + .05, z - .1], [0, end - .28, z - .1]], TAIL, DARK, [0, .3, -1]);
};

export const GIANTS = {
  // a high back, a domed head and the trunk hanging to the ground
  elephant: {
    trunk: [[-1.42, 1.5, 2.1, .3], [-1.1, 1.05, 2.45, .62], [0, .95, 2.62, .74], [.95, 1.05, 2.42, .56]],
    neck: { joint: [2, .95], low: { y: 1.9, z: 1.35, w: .42, h: .5, a: .3 }, poll: { y: 2.2, z: 1.7, w: .34, h: .42, a: .1 } },
    head: { angle: -1.05, length: .75, brow: [.36, .4], cheek: [.28, .3, .5], nose: [.18, .2], tip: COAT },
    front: { x: .38, z: .85, top: 1.3, knee: .65, w: [.24, .19, .21] },
    hind: { x: .38, z: -.95, top: 1.35, knee: .65, w: [.28, .19, .2], hock: -.04 },
    hoof: UNDER,
    extras(m) {
      m.tube(4, [{ y: 1.62, z: 2.06, w: .16, h: .17, a: -1.3, part: HEAD, c: COAT }, { y: .3, z: 2.2, w: .07, h: .08, a: -1.6, part: HEAD, c: UNDER }], [false, false]);
      m.pair([[.32, 2.4, 1.62], [.9, 2.02, 1.36], [.34, 1.55, 1.66]], HEAD, UNDER, [.8, .2, .6]); // ears
      m.pair([[.17, 1.62, 1.98], [.24, 1.56, 1.98], [.24, 1.22, 2.36]], HEAD, EXTRA, [1, .4, 0]); // short tusks
      m.flat([[-.05, 2, -1.42], [.05, 2, -1.42], [0, .95, -1.54]], TAIL, COAT, [0, .3, -1]);
    },
  },

  rhino: {
    trunk: [[-1.3, .95, 1.35, .24], [-1, .6, 1.62, .48], [0, .52, 1.6, .56], [.85, .58, 1.76, .44]],
    neck: { joint: [1.25, .8], low: { y: 1.22, z: 1.22, w: .3, h: .38, a: -.05 }, poll: { y: 1.12, z: 1.52, w: .22, h: .27, a: -.3 } },
    head: { angle: -.55, length: .72, brow: [.21, .25], cheek: [.18, .2, .5], nose: [.15, .14], tip: COAT },
    front: { x: .28, z: .74, top: .85, knee: .4, w: [.17, .13, .15] },
    hind: { x: .28, z: -.86, top: .95, knee: .42, w: [.21, .13, .14], hock: -.05 },
    hoof: DARK,
    extras(m) {
      // two horns on the nose, the front one long
      m.tube(3, [{ y: 1, z: 2.08, w: .08, h: .1, a: 1.1, part: HEAD, c: EXTRA }, { y: 1.5, z: 2.22, w: .012, h: .012, a: 1.3, part: HEAD, c: EXTRA }], [false, false]);
      m.pair([[.05, 1.13, 1.78], [.05, 1.08, 1.95], [0, 1.38, 1.92]], HEAD, EXTRA, [1, .3, 0]);
      m.pair([[.1, 1.4, 1.46], [.2, 1.36, 1.44], [.18, 1.58, 1.42]], HEAD, COAT, [.4, .2, 1]);
      strap(m, -1.3, 1.3, .8, .03);
    },
  },

  // the back falls from the shoulders, and half of the animal is neck
  giraffe: {
    trunk: [[-.95, 1.75, 2.1, .16], [-.75, 1.55, 2.35, .3], [0, 1.5, 2.55, .34], [.6, 1.5, 2.88, .28]],
    neck: { joint: [2.45, .6], low: { y: 2.65, z: .85, w: .17, h: .34, a: 1.05 }, poll: { y: 4.32, z: 1.5, w: .1, h: .14, a: .8 } },
    head: { angle: -.5, length: .6, brow: [.12, .15], cheek: [.09, .12, .5], nose: [.065, .07], tip: UNDER },
    front: { x: .19, z: .56, top: 1.75, knee: .92, w: [.13, .06, .08] },
    hind: { x: .19, z: -.7, top: 1.8, knee: .95, w: [.17, .06, .08], hock: -.1 },
    hoof: DARK,
    extras(m) {
      m.pair([[.05, 4.42, 1.5], [.08, 4.42, 1.53], [.08, 4.64, 1.45]], HEAD, DARK, [.6, .3, 1]);
      m.pair([[.1, 4.4, 1.45], [.26, 4.42, 1.4], [.12, 4.32, 1.47]], HEAD, COAT, [.2, .6, .8]);
      m.flat([[0, 2.86, .45], [0, 4.4, 1.36], [0, 4.3, 1.44], [0, 2.78, .7]], NECK, EXTRA, [1, .4, 0]); // mane
      strap(m, -.95, 2.05, 1.15, .03);
    },
  },

  bear: {
    trunk: [[-.8, .56, .9, .16], [-.62, .38, 1, .3], [0, .34, 1, .34], [.5, .36, 1.1, .28]],
    neck: { joint: [.82, .48], low: { y: .82, z: .74, w: .2, h: .24, a: .1 }, poll: { y: .92, z: .95, w: .17, h: .18, a: 0 } },
    head: { angle: -.3, length: .4, brow: [.17, .17], cheek: [.1, .11, .55], nose: [.06, .065], tip: DARK },
    front: { x: .2, z: .42, top: .6, knee: .3, w: [.14, .1, .12] },
    hind: { x: .2, z: -.52, top: .64, knee: .3, w: [.17, .1, .12], hock: -.02 },
    hoof: DARK,
    extras(m) {
      m.pair([[.08, 1.07, .92], [.17, 1.03, .91], [.15, 1.15, .9]], HEAD, COAT, [.2, .3, 1]);
      m.flat([[-.06, .9, -.8], [.06, .9, -.8], [0, .72, -.86]], TAIL, COAT, [0, .4, -1]);
    },
  },
};
