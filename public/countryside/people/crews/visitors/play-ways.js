// Free ways in a playground for a child that runs and for a pram: inside the outline, off every piece and out of the reach of the swings.
import { PIECES, roomOf, turnedBox } from '../../../../grounds/playgrounds/equipment.js';
import { walkway } from '../../ground.js';
import { within } from './place.js';

const { cos, PI, sin } = Math;
const EDGE = .7;  // metres from the outline
const ROUND = .5; // and from a piece
const TRIES = 14;

/** Whether nobody runs into anything at [u, v] of the playground */
export function open(play, u, v, margin = ROUND) {
  if (!within(play.local, u, v, EDGE)) return false;
  return play.pieces.every(p => {
    const [a, b, c, d] = turnedBox(p.name === 'swings' ? roomOf('swings', play.sand) : PIECES[p.name].box, p.q);
    return u < p.u + a - margin || u > p.u + b + margin || v < p.v + c - margin || v > p.v + d + margin;
  });
}

/** A way of `way` metres to either side of its middle: { at, yaw } or null. draw(n): 0 to 1 */
export function wayIn(play, f, env, way, draw) {
  const reach = [0, 1].map(k => Math.max(...play.local.map(p => Math.abs(p[k]))));
  for (let k = 0; k < TRIES; k++) {
    const [u, v] = reach.map((r, i) => (draw(20 + 3 * k + i) * 2 - 1) * r);
    const turn = draw(22 + 3 * k) * 2 * PI;
    let good = true;
    for (let t = -way; good && t <= way + .01; t += .5) good = open(play, u + t * sin(turn), v + t * cos(turn));
    const at = good && walkway(env, f.at(u, v), f.yaw + turn, way);
    if (at) return { at, yaw: f.yaw + turn };
  }
  return null;
}
