// Pieces that several shapes of the towns are made of, on top of sculpt() of public/nature/kit.js.
import { LAYER, face } from '../village/forms.js';

export { LAYER, face };
export const STEEL = [.6, .62, .63];
export const DARK = [.15, .15, .16];
export const RUBBER = [.1, .1, .11];
export const GLASS = [.2, .27, .31];
export const WHITE = [.93, .93, .9];
export const CONCRETE = [.66, .65, .62];
export const INK = [.1, .12, .14];

/** A body of constant section across: convex outline [[z, y], ...], from x0 to x1. col: the skin, ends: the two sides */
export function prism(S, outline, x0, x1, col, ends = col) {
  const mz = outline.reduce((s, p) => s + p[0], 0) / outline.length;
  const my = outline.reduce((s, p) => s + p[1], 0) / outline.length;
  outline.forEach(([z, y], i) => {
    const [w, h] = outline[(i + 1) % outline.length];
    const n = [0, z - w, h - y]; // across the edge
    const side = n[1] * ((y + h) / 2 - my) + n[2] * ((z + w) / 2 - mz) < 0 ? -1 : 1;
    face(S, [[x0, y, z], [x1, y, z], [x1, h, w], [x0, h, w]], col, [0, n[1] * side, n[2] * side]);
  });
  face(S, outline.map(([z, y]) => [x1, y, z]), ends, [1, 0, 0]);
  face(S, outline.map(([z, y]) => [x0, y, z]), ends, [-1, 0, 0]);
}

/** Upright board with its middle at x, z that faces +z: foot y, size w by h, thickness d */
export const board = (S, x, y, z, w, h, d, col) => S.box(x, y, z, w, h, d, col, { bottom: true });

/** Flat field on a face that looks along +z */
export const field = (S, x, y, z, w, h, col) => S.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], col);

/** Flat field on the side of a body, at x, that looks along sign(x) */
export function sideField(S, x, y, z, w, h, col) {
  face(S, [[x, y, z - w / 2], [x, y, z + w / 2], [x, y + h, z + w / 2], [x, y + h, z - w / 2]], col, [x, 0, 0]);
}

/** Wheel with its axle along x, standing on y = 0 */
export function wheel(S, x, z, r, w, sides = 7, col = RUBBER) {
  S.bar([x - w / 2, r, z], [x + w / 2, r, z], r, r, sides, col, 2);
}

/** The disc of a rim on the outer face of a wheel at x */
export function rim(S, x, z, r, w, share, col) {
  S.bar([x, r, z], [x + Math.sign(x) * (w / 2 + .03), r, z], r * share, r * share, 6, col, 1);
}

/** Post from below the ground to h */
export const post = (S, x, z, h, r, drop, col = STEEL, sides = 5) => S.bar([x, -drop - .15, z], [x, h, z], r, r, sides, col, 1);
