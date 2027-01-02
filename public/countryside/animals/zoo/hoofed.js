// Sika deer, llama and American bison: the plan of beasts.js with their own measures.
// Shoulder heights: sika deer .85 m, llama 1.1 m with the head at 1.7 m, bison cow 1.5 m (the usual figures of zoos). ESTIMATED: all other measures.
import { COAT, DARK, EXTRA, HEAD, NECK, TAIL, UNDER } from '../loft.js';

const DEER = {
  trunk: [[-.48, .62, .82, .08], [-.36, .5, .87, .15], [0, .46, .82, .17], [.33, .47, .86, .13]],
  neck: { joint: [.7, .32], low: { y: .84, z: .48, w: .065, h: .12, a: .95 }, poll: { y: 1.1, z: .62, w: .045, h: .06, a: .5 } },
  head: { angle: -.5, length: .28, brow: [.055, .065], cheek: [.045, .05, .5], nose: [.025, .03], tip: DARK },
  front: { x: .08, z: .28, top: .54, knee: .3, w: [.05, .022, .024] },
  hind: { x: .09, z: -.34, top: .6, knee: .36, w: [.075, .024, .026], hock: -.06 },
  hoof: DARK,
  extras(m) {
    m.pair([[.04, 1.15, .6], [.17, 1.2, .56], [.06, 1.08, .6]], HEAD, COAT, [.4, .4, 1]);
    // the white patch round a dark tail
    m.flat([[-.09, .8, -.49], [.09, .8, -.49], [.05, .6, -.47], [-.05, .6, -.47]], TAIL, EXTRA, [0, .2, -1]);
    m.flat([[-.025, .81, -.5], [.025, .81, -.5], [0, .66, -.54]], TAIL, DARK, [0, .3, -1]);
  },
};

export const HOOFED = {
  deer: DEER,

  // antlers with four points, as a sika buck carries them from late summer to April
  buck: {
    ...DEER,
    extras(m) {
      DEER.extras(m);
      m.pair([[.03, 1.15, .6], [.055, 1.15, .6], [.17, 1.37, .46]], HEAD, EXTRA, [.3, .3, 1]);
      m.pair([[.05, 1.2, .59], [.06, 1.25, .57], [.08, 1.27, .7]], HEAD, EXTRA, [.3, .3, 1]);
      m.pair([[.1, 1.25, .54], [.12, 1.28, .52], [.2, 1.36, .6]], HEAD, EXTRA, [.3, .3, 1]);
    },
  },

  llama: {
    trunk: [[-.56, .72, .98, .13], [-.42, .56, 1.1, .22], [0, .5, 1.08, .24], [.38, .52, 1.1, .19]],
    neck: { joint: [.95, .36], low: { y: 1.2, z: .52, w: .1, h: .13, a: 1.3 }, poll: { y: 1.6, z: .58, w: .07, h: .08, a: .8 } },
    head: { angle: -.2, length: .27, brow: [.065, .075], cheek: [.055, .06, .5], nose: [.035, .04] },
    front: { x: .11, z: .32, top: .62, knee: .36, w: [.075, .035, .035] },
    hind: { x: .12, z: -.4, top: .66, knee: .4, w: [.095, .037, .037], hock: -.05 },
    hoof: DARK,
    extras(m) {
      m.pair([[.03, 1.67, .56], [.065, 1.67, .56], [.07, 1.84, .55]], HEAD, COAT, [.2, .3, 1]); // ears stand straight up
      m.flat([[-.07, .98, -.56], [.07, .98, -.56], [.03, .68, -.62], [-.03, .68, -.62]], TAIL, UNDER, [0, .4, -1]);
    },
  },

  // the hump over the shoulders, a low heavy head and a beard
  bison: {
    trunk: [[-.95, .82, 1.12, .13], [-.7, .56, 1.24, .26], [-.05, .5, 1.42, .33], [.52, .46, 1.56, .28]],
    neck: { joint: [1.05, .6], low: { y: 1.08, z: .88, w: .22, h: .32, a: 0, c: EXTRA }, poll: { y: 1.08, z: 1.1, w: .15, h: .18, a: -.2, c: EXTRA } },
    head: { angle: -.95, length: .48, brow: [.17, .17], cheek: [.12, .14, .5], nose: [.075, .08], c: EXTRA },
    front: { x: .16, z: .48, top: .66, knee: .34, w: [.12, .055, .06], c: EXTRA },
    hind: { x: .16, z: -.66, top: .72, knee: .42, w: [.13, .05, .055], hock: -.07 },
    hoof: DARK,
    extras(m) {
      m.pair([[.13, 1.14, 1.12], [.19, 1.12, 1.1], [.27, 1.3, 1.08]], HEAD, DARK, [.2, .4, 1]); // horns
      m.flat([[-.09, .84, 1.24], [.09, .84, 1.24], [0, .54, 1.2]], HEAD, EXTRA, [0, 0, 1]); // beard
      m.flat([[-.1, .7, .7], [.1, .7, .7], [0, .4, .62]], NECK, EXTRA, [0, 0, 1]);
      m.flat([[-.03, 1.08, -.95], [.03, 1.08, -.95], [0, .56, -1.02]], TAIL, DARK, [0, .3, -1]);
    },
  },
};
