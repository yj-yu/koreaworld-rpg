// What stands in a yard all the year round: the beaten ground, the board with days and hours, benches, two lamps and, where there is a tightrope, its trestles.
//   Sizes are drawn by eye. What is written on the board: board.js.
import { ROPE } from './acts/feats.js';

export const STILL = 0, RADIUS = 6.6;
export const BOARD = [7.6, 5.4];          // metres east and south of the middle
const WOOD = 0x7a5638, DARK = 0x4a3524;
const BENCH = { r: 8.4, n: 9, from: -.95, to: .95 };
export const benches = Array.from({ length: BENCH.n }, (_, i) => BENCH.from + (BENCH.to - BENCH.from) * i / (BENCH.n - 1));
export const BENCH_R = BENCH.r;

/** ground(x, z): height above the middle of the yard, in metres from it. Returns what draws each part: (T) => shapes */
export function yardParts(THREE, ground, rope) {
  const RINGS = [0, 2.2, 4.4, RADIUS], N = 28, tone = [[.42, .33, .22], [.40, .31, .2], [.37, .29, .19]];
  const p = (r, i) => { const a = i / N * 2 * Math.PI, x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, ground(x, z) + .05, z]; };
  // the floor follows the ground: rings of a disc, each corner at its own height
  const floor = T => {
    const pos = [], nor = [], rgb = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) {
      const a = p(RINGS[r], i), b = p(RINGS[r], i + 1), c = p(RINGS[r + 1], i), d = p(RINGS[r + 1], i + 1);
      for (const t of r ? [[a, c, d], [a, d, b]] : [[a, c, d]]) for (const v of t) { pos.push(...v); nor.push(0, 1, 0); rgb.push(...tone[r]); }
    }
    T.raw(STILL, pos, nor, rgb);
  };
  // a rim of straw rope on the ground
  const rim = half => T => T.skin(STILL, Array.from({ length: N / 2 + 1 }, (_, j) => { const i = j + half * N / 2, [x, y, z] = p(RADIUS, i); return [x, y + .02, z, .05, .05, 0xb99c5e]; }), 3, false);
  const seats = T => {
    for (const a of benches) {
      const x = Math.sin(a) * BENCH.r, z = Math.cos(a) * BENCH.r, y = ground(x, z);
      T.box(STILL, WOOD, x, y + .42, z, 1.55, .06, .34, { ry: a });
      for (const s of [-.6, .6]) T.box(STILL, DARK, x + Math.cos(a) * s, y + .2, z - Math.sin(a) * s, .08, .42, .28, { ry: a });
    }
  };
  const board = T => {
    const [bx, bz] = BOARD, by = ground(bx, bz), turn = Math.atan2(bx, bz);
    for (const s of [-1, 1]) T.box(STILL, DARK, bx + Math.cos(turn) * s * .86, by + 1.05, bz - Math.sin(turn) * s * .86, .09, 2.2, .09, { ry: turn });
    T.box(STILL, WOOD, bx, by + 1.45, bz, 1.7, 1.28, .05, { ry: turn });
    T.box(STILL, DARK, bx, by + 2.18, bz, 2.1, .07, .34, { ry: turn });
    T.geo(STILL, new THREE.PlaneGeometry(1.6, 1.2), 0xffffff, bx + Math.sin(turn) * .031, by + 1.45, bz + Math.cos(turn) * .031, { ry: turn, pic: [0, 0, 1, 1] });
  };
  const lamps = T => {
    for (const s of [-1, 1]) {
      const x = s * 7.3, z = -4.2, y = ground(x, z);
      T.skin(STILL, [[x, y, z, .06, .06, 0x3a3f44], [x, y + 3.6, z, .04, .04]], 6);
      T.lit = 1; T.box(STILL, 0xfff1d0, x - s * .15, y + 3.62, z + .1, .34, .12, .22, { rx: .5 }); T.lit = 0;
    }
  };
  // two pairs of crossed poles carry the rope
  const trestles = T => {
    for (const s of [-1, 1]) {
      const x = s * ROPE.half, y0 = ground(x, ROPE.z);
      for (const q of [-1, 1]) T.skin(STILL, [[x, y0, ROPE.z + q * .75, .06, .06, WOOD], [x, ROPE.high - .06, ROPE.z - q * .02, .045, .045], [x, ROPE.high + .3, ROPE.z - q * .16, .04, .04]], 7, false);
      const f = s * ROPE.foot;
      T.box(STILL, DARK, f, ground(f, ROPE.z) + .12, ROPE.z, .1, .4, .1, { rz: s * .4 });
    }
  };
  return [floor, rim(0), rim(1), seats, board, lamps, ...rope ? [trestles] : []];
}
/** plain forms of the same things for the shadow */
export function yardShade(T, ground, rope) {
  for (const a of benches) { const x = Math.sin(a) * BENCH.r, z = Math.cos(a) * BENCH.r; T.box(STILL, 0, x, ground(x, z) + .3, z, 1.55, .3, .34, { ry: a }); }
  const [bx, bz] = BOARD, by = ground(bx, bz), turn = Math.atan2(bx, bz);
  T.box(STILL, 0, bx, by + 1.45, bz, 1.7, 1.4, .1, { ry: turn });
  for (const s of [-1, 1]) {
    T.skin(STILL, [[bx + Math.cos(turn) * s * .86, by, bz - Math.sin(turn) * s * .86, .05, .05, 0], [bx + Math.cos(turn) * s * .86, by + 2.1, bz - Math.sin(turn) * s * .86, .05]], 3);
    const x = s * 7.3, z = -4.2, y = ground(x, z);
    T.skin(STILL, [[x, y, z, .06, .06, 0], [x, y + 3.7, z, .05]], 3);
    if (rope) for (const q of [-1, 1]) T.skin(STILL, [[s * ROPE.half, ground(s * ROPE.half, ROPE.z), ROPE.z + q * .75, .06, .06, 0], [s * ROPE.half, ROPE.high + .3, ROPE.z - q * .16, .04]], 3, false);
  }
}
