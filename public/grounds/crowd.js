// The people in the stands: a sample of the seats that the model really has, in blocks that fill one after another and jump up together.
import { spectator } from './figures.js';

export const BLOCKS = 10;
const ROW = [0, .57, -.58, 1.15, -1.14, 1.72]; // metres to the neighbours in the row

const { atan2, ceil, cos, max, sin } = Math;

/** Adds the spectators to the shapes, six to a seat of the sample, one bone for each block. seats: [[x, y, z], ...] in the frame of the mesh, look: what they watch. They fill by lot, not row by row. from: number of the first */
export function addCrowd(T, first, seats, look, cold, from = 0) {
  seats.forEach(([x, y, z], k) => {
    const yaw = atan2(look[0] - x, look[1] - z);
    ROW.forEach((side, i) => spectator(T, first + (from + k) % BLOCKS, [x + cos(yaw) * side, y, z - sin(yaw) * side], yaw, (from + k) * ROW.length + i, cold));
  });
}

/** share: part of the seats that are taken; joy: 1 when all jump, 0 at rest */
export function moveCrowd(rig, first, share, joy, t) {
  const taken = ceil(max(0, share) * BLOCKS - .01);
  for (let i = 0; i < BLOCKS; i++) {
    if (i >= taken) rig.hide(first + i);
    else rig.put(first + i, 0, joy * .34 * Math.abs(sin(t * 6.4 + i * 1.9)), 0);
  }
  return taken;
}
