// Pieces the shapes of figures.js and visitors/figures.js are made of: rings of upright tubes, the face, the shaft of a tool.
import { GROUND, HEAD, NECK, TOOL, TRUNK } from './body.js';
import { GEAR, SKIN } from './dress.js';

const UP = -Math.PI / 2; // tubes that run upright: w is half the width, h half the depth, `low` the colour of the back
export const ring = (y, w, h, part, c, more) => ({ y, z: 0, w, h, a: UP, part, c, ...more });

// parts that go along with their bone in full
export const H = HEAD + .5;
export const T = TOOL + .5; // held in the right palm and hanging down from it
export const G = GROUND + .5;
export const B = TRUNK + .5;

/** back: colour of the back of the head, crown: of its top from afar, k: its size */
export function face(m, near, back, crown = back, k = 1) {
  const at = (y, w, h, z = 0) => ({ ...ring(NECK + y * k, w * k, h * k, H, SKIN, { low: back }), z });
  if (near) m.tube(6, [at(.012, .042, .05, .012), at(.075, .068, .083, .01), at(.15, .074, .094), at(.215, .058, .076, -.004)], [true, true]);
  else m.tube(4, [at(.01, .052, .066), { ...at(.22, .06, .074), c: crown }], [false, true]);
}

/** A stick of three sides from y to y */
export const stick = (m, y0, y1, r, c = GEAR) => m.tube(3, [ring(y0, r, r, T, c), ring(y1, r, r, T, c)], [false, false]);
