// What stands on the treads of a field: rows of graves or walls for urns, with room for the stairs in the middle. Pure rules, tested by tests/countryside-cemetery.mjs.
//   ESTIMATED: which field has mounds, which flat graves, their distance from each other, how many places are still free.
import { hash } from '../../nature/kit.js';
import { AT, edgeAt } from './terrace.js';

export const STAIRS = .85; // half the width of the stairs
const ROOM = 2.75;         // metres from grave to grave
const LEAST = 3.3;         // metres of depth a grave with its stone needs
const EMPTY = .12;         // share of places that nobody lies in yet
const WALLS = 2;           // fields with walls in a memorial park, the ones next to the gate

/** 'walls', 'flat' or 'mounds' for field number i of a cemetery */
export function styleOf(memorial, i, seed) {
  if (memorial && i < WALLS) return 'walls';
  return hash(seed, i, 41) < (memorial ? .7 : .25) ? 'flat' : 'mounds';
}

/** Graves of a tread: { u, v (middle of the mound), seed } */
export function gravesOn(tread, seed) {
  const out = [];
  const [left, right] = [AT[tread.from] + ROOM / 2, AT[tread.to] - ROOM / 2];
  for (const e of [-1, 1]) {
    for (let k = 0; ; k++) {
      const u = e * (STAIRS + .35 + ROOM / 2 + k * ROOM);
      if (u < left || u > right) break;
      const [a, b] = [edgeAt(tread.up, u), edgeAt(tread.low, u)];
      const own = Math.abs(Math.round(u * 10)) * 2 + (e > 0 ? 1 : 0) + tread.up.length * Math.round(a * 10);
      if (b - a < LEAST || hash(seed, own, 42) < EMPTY) continue;
      out.push({ u, v: a + 1.35 + (b - a - LEAST) * .3, seed: Math.floor(hash(seed, own, 43) * 1e5) });
    }
  }
  return out;
}

/** Pieces of the walls on a tread: { a: [u, v], b: [u, v] } along its upper edge, open at the stairs */
export function wallsOn(tread) {
  const out = [];
  const back = 1.1; // metres from the foot of the slope to the wall
  const at = u => [u, edgeAt(tread.up, u) + back];
  for (let i = tread.from; i < tread.to; i++) {
    let [a, b] = [AT[i], AT[i + 1]];
    if (b > 0 && a < 0) continue;
    if (a === 0) a = STAIRS + .5;
    if (b === 0) b = -STAIRS - .5;
    out.push({ a: at(a), b: at(b) });
  }
  return out;
}
