// A glazed porch for a museum that the game knows only as a building of its map (Naju, Iksan). ESTIMATED: which side has the door, shape and size of the porch.
import { createOutside } from './outside.js';
const FRAME = [.24, .25, .27], GLASS = [.36, .47, .52], PALE = [.78, .77, .73], WOOD = [.5, .38, .27], PAPER = [.9, .88, .82];

export function* porch(S) {
  S.box(0, 0, -.9, 7.2, .12, 3.6, PALE).box(0, 3.2, -.7, 7.4, .28, 3.8, PALE); // a shallow lobby of glass before the wall of the building
  for (const x of [-3.3, 3.3]) S.box(x, .12, .8, .22, 3.08, .22, FRAME);
  yield;
  S.box(0, .12, -1.2, 5.6, 3.08, .06, GLASS);
  for (let i = 0; i <= 6; i++) S.box(-2.8 + i * .933, .12, -1.16, .07, 3.08, .1, FRAME);
  S.box(0, 2.45, -1.16, 5.6, .08, .1, FRAME);
  for (const x of [-.12, .12]) S.bar([x, .95, -1.05], [x, 1.45, -1.05], .016, .016, 6, PALE);
  yield;
  for (const e of [-.7, .7]) S.box(4.6 + e, 0, .9, .08, 1.8, .08, WOOD);
  S.box(4.6, .8, .92, 1.5, .95, .05, PAPER).box(4.6, 1.5, .95, 1.3, .12, .02, FRAME);
  for (let i = 0; i < 4; i++) S.box(4.6 - .1 * (i % 2), 1.32 - i * .13, .95, 1.1 - .2 * (i % 2), .04, .02, [.55, .55, .53]);
}

/** gate: { x, z, yaw } two metres before the door */
export const createPorch = (K, { x, z, yaw }) => createOutside(K, 'museum-porch', { x: x - Math.sin(yaw) * .6, z: z - Math.cos(yaw) * .6, yaw, foot: [x, z] }, porch);
