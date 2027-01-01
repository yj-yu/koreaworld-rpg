// Things that keep people out of the water, and the staff that shows its level. Metres.
// Source: signs, rails and ladders are among the safety works the Korea Rural Community Corporation puts up at its canals and stations (JAKO201610252174936).
// ESTIMATED: their sizes and distances, the words on the board.
import { panel } from '../field/parts.js';
import { BOARD, DARK, RAIL, STEEL, WARNING } from './palette.js';

export const WORDS = ['위험', '수심이 깊으니', '들어가지 마시오'];

/** Rail through points [x, y (foot), z] of the current frame, 1.1 m high */
export function rail(far, near, points, col = RAIL) {
  for (const [x, y, z] of points) far.bar([x, y - .2, z], [x, y + 1.1, z], .03, .03, 4, col, 1);
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1], points[i]];
    const at = (r, h) => [r[0], r[1] + h, r[2]];
    far.bar(at(p, 1.07), at(q, 1.07), .03, .03, 4, col);
    near.bar(at(p, .58), at(q, .58), .022, .022, 4, col);
  }
}

/** Board on two posts. put(S) sets the frame at its foot, look: [x, z, nx, nz] of its face on the ground, y: height of the foot */
export function board(out, put, [x, z, nx, nz], y) {
  const { far, near } = out;
  put(far);
  put(near);
  for (const e of [-1, 1]) far.bar([e * .42, -.3, 0], [e * .42, 1.75, 0], .03, .03, 5, STEEL, 1);
  far.box(0, .95, .05, 1.1, .78, .04, BOARD, { bottom: true });
  panel(near, 0, .115, 0, 1.43, 1.04, .26, WARNING);
  const face = d => [x + nx * d, z + nz * d];
  out.text(WORDS[0], ...face(.16), nx, nz, .3, y + 1.46, .2, [.97, .97, .95]);
  out.text(WORDS[1], ...face(.12), nx, nz, .44, y + 1.22, .14, DARK);
  out.text(WORDS[2], ...face(.12), nx, nz, .44, y + 1.02, .14, WARNING);
}

/** Rungs down a wall that looks to +z, with a hoop over its top edge to hold on to. from: foot, to: top edge */
export function ladder(S, x, z, from, to) {
  for (const e of [-1, 1]) {
    S.bar([x + e * .2, from, z + .1], [x + e * .2, to + .55, z + .1], .02, .02, 4, STEEL);
    S.bar([x + e * .2, to + .55, z + .1], [x + e * .2, to + .55, z - .08], .02, .02, 4, STEEL);
    S.bar([x + e * .2, to + .55, z - .08], [x + e * .2, to - .02, z - .08], .02, .02, 4, STEEL);
  }
  for (let y = from + .15; y < to; y += .3) S.bar([x - .2, y, z + .1], [x + .2, y, z + .1], .016, .016, 3, STEEL);
}

/** Staff on a wall that looks to +z: a white plate with a mark every 10 cm, longer ones every half metre */
export function staff(S, x, z, y, h) {
  S.box(x, y, z + .03, .16, h, .04, BOARD, { bottom: true });
  for (let k = 0; k * .1 < h - .05; k++) panel(S, 0, z + .09, x + (k % 5 ? -.035 : 0), y + k * .1 + .02, k % 5 ? .07 : .14, .035, k % 5 ? DARK : WARNING);
}
