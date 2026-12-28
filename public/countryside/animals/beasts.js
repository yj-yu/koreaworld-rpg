// Cattle, horses, sheep, goats and dogs: every four-legged animal is the same plan with its own measures, near in at most 144 triangles, far in at most 36.
// Shoulder heights: Hanwoo cow 1.25 m, dairy cow 1.42 m, Jeju horse 1.2 m (mares 1.13 to 1.27, stallions 1.22 to 1.29: Wikipedia, Jeju horse),
//   sheep .7 m, black goat .6 m, Jindo dog .5 m. ESTIMATED: all other measures, by the usual proportions of the kinds.
// Rings of the trunk are [z, lowest, highest, half width].
import { COAT, DARK, EXTRA, HEAD, LEG_FL, LEG_FR, LEG_HL, LEG_HR, NECK, TAIL, UNDER, model } from './loft.js';

const CATTLE = {
  trunk: [[-.78, .92, 1.14, .12], [-.6, .62, 1.21, .25], [-.02, .5, 1.19, .34], [.48, .5, 1.25, .25]],
  neck: { joint: [.92, .5], low: { y: 1.02, z: .78, w: .14, h: .23, a: .55 }, poll: { y: 1.25, z: 1.07, w: .08, h: .12, a: .3 } },
  head: { angle: -.75, length: .47, brow: [.115, .13], cheek: [.1, .12, .5], nose: [.065, .07] },
  front: { x: .16, z: .42, top: .66, knee: .36, w: [.085, .05, .055] },
  hind: { x: .17, z: -.58, top: .72, knee: .44, w: [.12, .055, .055], hock: -.07 },
  hoof: DARK,
  extras(m) {
    m.pair([[.09, 1.3, 1.05], [.27, 1.25, 1.02], [.11, 1.21, 1.08]], HEAD, COAT); // ears
    m.flat([[-.04, 1.12, -.79], [.04, 1.12, -.79], [.02, .62, -.86], [-.02, .62, -.86]], TAIL, COAT, [0, .3, -1]);
    m.flat([[-.045, .66, -.86], [.045, .66, -.86], [0, .42, -.87]], TAIL, DARK, [0, .3, -1]);
  },
};

const horned = (m, y, z) => m.pair([[.05, y, z - .03], [.09, y, z + .02], [.15, y + .13, z + .05]], HEAD, EXTRA);

export const BEASTS = {
  hanwoo: {
    ...CATTLE,
    extras(m) {
      CATTLE.extras(m);
      horned(m, 1.33, 1.09);
    },
  },

  // longer, higher and leaner, no horns, an udder
  dairy: {
    trunk: [[-.88, 1.1, 1.36, .13], [-.66, .78, 1.41, .27], [-.02, .6, 1.35, .35], [.54, .6, 1.42, .23]],
    neck: { joint: [1.02, .55], low: { y: 1.17, z: .87, w: .12, h: .22, a: .5 }, poll: { y: 1.42, z: 1.22, w: .08, h: .12, a: .3 } },
    head: { angle: -.75, length: .52, brow: [.11, .13], cheek: [.095, .12, .5], nose: [.065, .07] },
    front: { x: .15, z: .46, top: .78, knee: .43, w: [.085, .05, .055] },
    hind: { x: .19, z: -.62, top: .88, knee: .52, w: [.12, .055, .055], hock: -.07 },
    hoof: DARK,
    extras(m) {
      m.pair([[.09, 1.47, 1.2], [.28, 1.42, 1.17], [.11, 1.38, 1.23]], HEAD, COAT);
      m.flat([[-.04, 1.33, -.88], [.04, 1.33, -.88], [.02, .55, -.95], [-.02, .55, -.95]], TAIL, COAT, [0, .3, -1]);
      m.tube(3, [{ y: .72, z: -.4, w: .17, h: .2, a: -Math.PI / 2, c: EXTRA }, { y: .52, z: -.42, w: .06, h: .07, a: -Math.PI / 2, c: EXTRA }], [false, false]);
    },
  },

  // short in the leg, a deep belly and a big head
  horse: {
    trunk: [[-.72, .84, 1.08, .13], [-.52, .66, 1.2, .24], [-.02, .58, 1.13, .28], [.42, .56, 1.2, .2]],
    neck: { joint: [.9, .42], low: { y: 1.1, z: .66, w: .1, h: .2, a: .85 }, poll: { y: 1.42, z: .9, w: .065, h: .1, a: .5 } },
    head: { angle: -.85, length: .5, brow: [.08, .12], cheek: [.075, .12, .4], nose: [.05, .06] },
    front: { x: .13, z: .38, top: .7, knee: .4, w: [.08, .045, .05] },
    hind: { x: .14, z: -.52, top: .76, knee: .46, w: [.12, .05, .05], hock: -.07 },
    hoof: DARK,
    extras(m) {
      m.pair([[.03, 1.5, .9], [.075, 1.5, .92], [.055, 1.63, .92]], HEAD, COAT);
      // the mane stands over the neck, black in most of them; the tail nearly touches the ground
      m.flat([[0, 1.2, .4], [0, 1.33, .6], [0, 1.22, .62]], NECK, EXTRA, [.5, 1, 0]);
      m.flat([[0, 1.33, .6], [0, 1.56, .88], [0, 1.46, .84], [0, 1.22, .62]], NECK, EXTRA, [.5, 1, 0]);
      m.flat([[-.04, 1.06, -.72], [.04, 1.06, -.72], [.08, .55, -.84], [0, .24, -.84], [-.08, .55, -.84]], TAIL, EXTRA, [0, .4, -1]);
    },
  },

  // a barrel of wool on thin legs
  sheep: {
    trunk: [[-.47, .42, .62, .13], [-.36, .32, .71, .22], [0, .28, .72, .25], [.33, .31, .71, .2]],
    neck: { joint: [.52, .3], low: { y: .64, z: .42, w: .12, h: .14, a: .7 }, poll: { y: .78, z: .54, w: .07, h: .08, a: .4 } },
    head: { angle: -.7, length: .24, brow: [.065, .075], cheek: [.06, .065, .45], nose: [.038, .04], c: UNDER },
    front: { x: .1, z: .26, top: .36, knee: .2, w: [.05, .026, .03], c: UNDER },
    hind: { x: .11, z: -.29, top: .38, knee: .22, w: [.06, .028, .03], hock: -.03, c: UNDER },
    hoof: DARK,
    extras(m) {
      m.pair([[.05, .81, .53], [.16, .77, .5], [.06, .75, .55]], HEAD, UNDER);
      m.flat([[-.04, .6, -.47], [.04, .6, -.47], [0, .4, -.5]], TAIL, COAT, [0, .4, -1]);
    },
  },

  goat: {
    trunk: [[-.4, .4, .56, .08], [-.3, .32, .6, .14], [0, .25, .59, .18], [.28, .28, .61, .12]],
    neck: { joint: [.46, .27], low: { y: .56, z: .38, w: .06, h: .1, a: .9 }, poll: { y: .75, z: .5, w: .045, h: .06, a: .5 } },
    head: { angle: -.75, length: .21, brow: [.05, .06], cheek: [.045, .055, .45], nose: [.028, .032] },
    front: { x: .075, z: .24, top: .34, knee: .19, w: [.045, .022, .026] },
    hind: { x: .085, z: -.27, top: .38, knee: .22, w: [.055, .024, .026], hock: -.04 },
    hoof: DARK,
    extras(m) {
      m.pair([[.045, .78, .49], [.14, .75, .46], [.05, .72, .51]], HEAD, COAT);
      m.pair([[.02, .8, .51], [.04, .8, .49], [.07, .94, .39]], HEAD, EXTRA); // horns, swept back
      m.flat([[0, .62, .58], [0, .6, .64], [0, .5, .6]], HEAD, DARK, [1, .3, 0]); // beard
      m.flat([[-.025, .55, -.39], [.025, .55, -.39], [0, .66, -.46]], TAIL, COAT, [0, 1, -.4]);
    },
  },

  // Jindo: pricked ears and a tail carried in a curl over the back
  dog: {
    curl: true,
    trunk: [[-.29, .34, .45, .06], [-.22, .3, .49, .1], [0, .27, .48, .11], [.2, .25, .5, .1]],
    neck: { joint: [.42, .19], low: { y: .48, z: .26, w: .07, h: .09, a: .9 }, poll: { y: .6, z: .31, w: .06, h: .07, a: .4 } },
    head: { angle: -.2, length: .23, brow: [.065, .07], cheek: [.036, .04, .78], nose: [.022, .025], tip: DARK },
    front: { x: .065, z: .17, top: .32, knee: .17, w: [.04, .022, .026] },
    hind: { x: .07, z: -.2, top: .36, knee: .18, w: [.055, .024, .026], hock: -.05 },
    hoof: UNDER,
    extras(m) {
      m.pair([[.02, .66, .33], [.065, .64, .32], [.05, .75, .33]], HEAD, COAT, [.3, .3, 1]);
      m.tube(3, [
        { y: .44, z: -.27, w: .03, h: .03, a: 2.2, part: TAIL }, { y: .58, z: -.32, w: .045, h: .045, a: 1.6, part: TAIL },
        { y: .62, z: -.22, w: .02, h: .02, a: 0, part: TAIL, c: UNDER }], [false, false]);
    },
  },
};

const ringOf = ([z, lo, hi, w]) => ({ y: (lo + hi) / 2, z, w, h: (hi - lo) / 2, low: UNDER });

/** Place `d` metres along the head from the poll */
const along = ({ neck, head }, d) => [neck.poll.y + Math.sin(head.angle) * d, neck.poll.z + Math.cos(head.angle) * d];

/** The full animal, for the ones close by */
export function near(b) {
  const m = model();
  const { low, poll } = b.neck;
  m.tube(6, [...b.trunk.map(ringOf), { ...low, part: NECK }, { ...poll, part: HEAD }], [true, false]);
  const { head } = b;
  const c = head.c ?? COAT;
  const face = (d, [w, h], more) => {
    const [y, z] = along(b, d);
    return { y, z, w, h, a: head.angle, part: HEAD, c, ...more };
  };
  m.tube(4, [face(-.02, head.brow), face(head.length * head.cheek[2], head.cheek), face(head.length, head.nose, { c: head.tip ?? UNDER })], [false, true]);
  for (const [leg, parts] of [[b.front, [LEG_FL, LEG_FR]], [b.hind, [LEG_HL, LEG_HR]]]) {
    parts.forEach((part, i) => {
      const x = i ? -leg.x : leg.x;
      const at = { a: -Math.PI / 2, part };
      const col = leg.c ?? COAT;
      m.tube(3, [
        { ...at, x: x * .92, y: leg.top, z: leg.z, w: leg.w[0], h: leg.w[0] * 1.5, c: col },
        { ...at, x, y: leg.knee, z: leg.z + (leg.hock || 0), w: leg.w[1], h: leg.w[1] * 1.1, c: col },
        { ...at, x, y: 0, z: leg.z, w: leg.w[2], h: leg.w[2] * 1.2, c: b.hoof }], [false, false]);
    });
  }
  b.extras(m);
  return m.done();
}

/** The same animal from further away: a box, a neck, a wedge for the head and flat legs that cross */
export function far(b) {
  const m = model();
  const [, rump, belly, chest = belly] = b.trunk; // a straight back has no ring for the belly
  const { poll } = b.neck;
  const slim = r => ({ ...ringOf(r), w: r[3] * .85 });
  const back = slim(rump);
  back.z = (b.trunk[0][0] + rump[0]) / 2;
  back.y -= .02;
  const front = slim(chest);
  front.h = (chest[2] - Math.min(belly[1], chest[1])) / 2;
  front.y = chest[2] - front.h;
  m.tube(4, [back, front, { ...poll, h: poll.h * 1.2, part: HEAD }], [true, false]);
  const [ny, nz] = along(b, b.head.length);
  const [w, h] = b.head.brow;
  const c = b.head.c ?? COAT;
  const nose = [0, ny - b.head.nose[1], nz];
  const [top, low] = [[poll.y + h, poll.z], [poll.y - h, poll.z - .02]];
  m.pair([[w, ...top], [w, ...low], nose], HEAD, c);
  m.flat([[-w, ...top], [w, ...top], nose], HEAD, c, [0, 1, .5]);
  for (const [leg, parts] of [[b.front, [LEG_FL, LEG_FR]], [b.hind, [LEG_HL, LEG_HR]]]) {
    parts.forEach((part, i) => {
      const s = i ? -1 : 1;
      const [t, f] = [leg.w[0] * 1.3, leg.w[2]];
      const col = leg.c ?? COAT;
      m.flat([[s * leg.x, leg.top, leg.z + t], [s * leg.x, leg.top, leg.z - t], [s * leg.x, 0, leg.z - f], [s * leg.x, 0, leg.z + f]], part, col, [s, .4, 0]);
    });
  }
  const [z, , hi] = b.trunk[0];
  const tip = b.curl ? [0, hi * 1.45, z] : [0, hi * .5, z - .05];
  m.flat([[-.1 * hi, hi - .04, z], [.1 * hi, hi - .04, z], tip], TAIL, b.curl ? COAT : DARK, [0, .4, -1]);
  return m.done();
}
