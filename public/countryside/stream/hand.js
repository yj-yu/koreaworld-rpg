// The hand that sets the shapes on a bank: pieces that stand on level ground, on the slope over legs, or in the water.
import { createPen } from '../harbour/pen.js';

const WATER = 3;

/** Local frame of a bank: u along the shore, v towards the water */
export function createHand(env, out, bank) {
  const pen = createPen(env, out, bank.x, bank.z, bank.yaw);
  const ground = (u, v) => env.H(...bank.at(u, v));
  return {
    pen,
    ground,
    far: out.far,
    near: out.near,
    /** Moves both frames to height y at a place of the bank */
    put(u, v, y, turn = 0) {
      const [x, z] = bank.at(u, v);
      out.far.at(x, y, z, bank.yaw + turn);
      out.near.at(x, y, z, bank.yaw + turn);
    },
    /** Free of roads, buildings and water */
    free: (u, v, r) => env.free(...bank.at(u, v), r),
    /** Water with no way over it: a circle a floating or standing thing may take */
    open(u, v, r) {
      const round = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]];
      return round.every(([a, b]) => env.cover(...bank.at(u + a, v + b)) === WATER) && !env.road(...bank.at(u, v), r);
    },
    /** No way within r, wet or dry: for things that go down the bank into the water */
    clear: (u, v, r) => !env.road(...bank.at(u, v), r),
    solid(u, v, r, top) { out.solid(...bank.at(u, v), r, top); },
    /** Lowest and highest ground under a rectangle */
    range(u, v, a, b) {
      const list = [[0, 0], [a, b], [-a, b], [a, -b], [-a, -b]].map(([p, q]) => ground(u + p, v + q));
      return { low: Math.min(...list), high: Math.max(...list) };
    },
  };
}
