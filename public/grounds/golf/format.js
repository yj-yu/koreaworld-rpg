// Rows of the golf tiles (public/data/grounds/golf_*.bin), written by scripts/bake-grounds-golf.mjs. After its middle every row has its kind and:
//   green  du, dv of the pin (dm), outline     tee    direction of play, half the distance of the markers (dm, 0: none), colour, number of the hole (0: not mapped), outline
//   bunker outline     water  outline     stake  metres to the green, direction to the tee
//   net    du, dv from its middle to one end (dm), height (dm)     bays   yaw, length (dm)
// Directions and yaws are whole steps of TURN.
import { unpackPoints } from '../format.js';

export const KINDS = ['green', 'tee', 'bunker', 'water', 'stake', 'net', 'bays'];
export const STEPS = 512;
const TURN = 2 * Math.PI / STEPS;
/** Metres a shape reaches out of its outline */
export const EDGE = { green: .9, tee: .6, bunker: .9, water: 1.2 };
export const BAYS_DEEP = 6;

export const toSteps = yaw => ((Math.round(yaw / TURN) % STEPS) + STEPS) % STEPS;

function outline(row, from, x, z) {
  const points = unpackPoints(row, from, (row.length - from) / 2, x, z).map(p => [p[0] - x, p[1] - z]);
  return { P: points, reach: Math.max(...points.map(p => Math.hypot(...p))) };
}

const READ = {
  green: (row, x, z) => ({ pin: [row[3] / 10, row[4] / 10], ...outline(row, 5, x, z) }),
  tee: (row, x, z) => ({ dir: row[3] * TURN, half: row[4] / 10, colour: row[5], hole: row[6], ...outline(row, 7, x, z) }),
  bunker: (row, x, z) => outline(row, 3, x, z),
  water: (row, x, z) => outline(row, 3, x, z),
  stake: row => ({ metres: row[3], dir: row[4] * TURN, reach: .5 }),
  net: row => ({ end: [row[3] / 10, row[4] / 10], tall: row[5] / 10, reach: Math.hypot(row[3], row[4]) / 10 + .3 }),
  bays: row => ({ yaw: row[3] * TURN, long: row[4] / 10, reach: Math.hypot(row[4] / 20, BAYS_DEEP / 2) + .8 }),
};

/** A site from a row. P: outline in metres round its middle, area() above 0 */
export function decode(row, x, z) {
  const kind = KINDS[row[2]];
  const { reach, ...rest } = READ[kind](row, x, z);
  return { yaw: 0, ...rest, kind, x, z, r: reach + (EDGE[kind] || 0), k: `${kind},${Math.round(x * 10)},${Math.round(z * 10)}` };
}
