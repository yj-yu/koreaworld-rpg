// What stands in a pen and where its animals walk. Everything keeps clear of the fence and of each other, always the same for the same pen.
// ESTIMATED: all of it. The board faces the nearest mapped path, the shelter stands on the other side.
import { hash } from '../../../public/nature/kit.js';
import { BREEDS } from '../../../public/countryside/animals/species.js';
import { depth, heart, middle, nearest } from './geometry.mjs';

const { atan2, cos, hypot, max, min, PI, sin, sqrt } = Math;
const WALL = 1; // metres between a walking animal and the fence

/** Half length and half width of the shelter for a breed, in metres */
const SHELTER = { elephant: [5, 3.4], giraffe: [4.4, 3], bison: [3.4, 2], camel: [3.2, 2], zebra: [3, 1.8], llama: [2.6, 1.6], deer: [2.6, 1.5], buck: [2.6, 1.5], tiger: [2.8, 1.6], lion: [2.8, 1.6], brownBear: [2.8, 1.7], blackBear: [2.4, 1.5] };
const PLAIN = [2, 1.3];

/** What each breed gets besides a shelter: [thing, how many] */
const WANTS = {
  lion: [['ledge', 1], ['log', 1]], lioness: [], tiger: [['pool', 1], ['ledge', 1], ['log', 1]], leopard: [['frame', 1]], jaguar: [['frame', 1], ['log', 1]], lynx: [['frame', 1], ['ledge', 1]],
  hyena: [['ledge', 1], ['log', 1]], wolf: [['ledge', 1], ['log', 1]], brownBear: [['pool', 1], ['frame', 1], ['log', 1]], blackBear: [['pool', 1], ['frame', 1], ['log', 1]],
  macaque: [['ropes', 1], ['ledge', 1]], elephant: [['pool', 1], ['bales', 1]], giraffe: [['tall', 1]], zebra: [['rack', 1]], donkey: [['rack', 1]], pony: [['rack', 1]], camel: [['bales', 1]], bison: [['bales', 1]],
  llama: [['rack', 1]], buck: [], deer: [['rack', 1], ['log', 1]], stork: [['pool', 1], ['perch', 1]], crane: [['reeds', 1]], ostrich: [['trough', 1]], dog: [['log', 1]],
};
/** Metres round the middle of a thing that it takes for itself */
export const ROOM = { pool: 2.6, ledge: 1.8, log: 1.5, frame: 2.3, ropes: 2.4, rack: 1.2, tall: .8, bales: 1.4, perch: 1, reeds: 1.2, trough: 1 };
/** Pens where water is the point, by the name on the board */
const WET = { 수달: 'pool', 물개: 'pool' };

/** Point of the edge for the board: { x, z, nx, nz }, n: outwards to the people */
export function boardAt(P, paths) {
  let best = { d: Infinity };
  const eye = middle(P);
  for (let i = 0; i < P.length; i++) {
    const [[a, b], [c, e]] = [P[i], P[(i + 1) % P.length]];
    const l = hypot(c - a, e - b);
    if (l < 2.4) continue; // a board needs a straight piece of fence
    const [x, z] = [(a + c) / 2, (b + e) / 2];
    let [nx, nz] = [(e - b) / l, (a - c) / l];
    if (depth(P, x + nx * .3, z + nz * .3) > 0) [nx, nz] = [-nx, -nz];
    // a path on the outer side counts; without any the longest piece is taken
    const d = min(...paths.map(L => { const q = nearest(L, x + nx * 2, z + nz * 2); return (q.x - x) * nx + (q.z - z) * nz > 0 ? q.d : Infinity; }), 60 - l + hypot(x - eye[0], z - eye[1]) * .01);
    if (d < best.d) best = { d, x, z, nx, nz };
  }
  return best.d < Infinity ? best : null;
}

/** pen: { outline, name, animals }, returns { board, things: [{ t, x, z, yaw, a, b }], herds: [[breed, [[x, z, yaw]]]] } */
export function furnish(pen, paths, seed) {
  const P = pen.outline;
  const taken = [];
  const free = (x, z, r, wall = r) => depth(P, x, z) > wall && taken.every(q => hypot(q.x - x, q.z - z) > q.r + r);
  const board = boardAt(P, paths);
  const [hx, hz, room] = heart(P);
  const things = [];
  const put = (t, x, z, r, more) => { taken.push({ x, z, r }); things.push({ t, x, z, yaw: 0, ...more }); };

  /** A free place with room r: the best of many by `score` */
  const search = (r, k, score, wall = r + .6) => {
    let best = null;
    const reach = max(...P.map(([x, z]) => hypot(x - hx, z - hz)));
    for (let i = 0; i < 260; i++) {
      const a = hash(seed + k, i, 91) * 2 * PI;
      const d = reach * sqrt(hash(seed + k, i, 92));
      const [x, z] = [hx + d * cos(a), hz + d * sin(a)];
      if (!free(x, z, r, wall)) continue;
      const s = score(x, z);
      if (!best || s > best[2]) best = [x, z, s];
    }
    return best;
  };

  const first = pen.animals[0]?.[0];
  const away = (x, z) => (board ? hypot(x - board.x, z - board.z) : 0) - 2 * max(0, depth(P, x, z) - 4);
  if (room > 2.6 && pen.kind !== 'net') {
    const [a, b] = (SHELTER[first] || PLAIN).map(v => min(v, room * .62));
    const r = hypot(a, b) * .86;
    const at = search(r, 1, away, r + .2);
    if (at) {
      const q = nearest(P, at[0], at[1], true);
      put('shelter', at[0], at[1], r, { yaw: atan2(at[0] - q.x, at[1] - q.z), a, b }); // its back to the fence
    }
  }
  const wants = [...(WET[pen.name] ? [[WET[pen.name], 1]] : []), ...pen.animals.flatMap(([breed]) => WANTS[breed])];
  const seen = new Set();
  wants.forEach(([t], i) => {
    if (seen.has(t)) return;
    seen.add(t);
    const k = t === 'pool' ? min(1.5, max(.7, room / 6)) : 1;
    const r = ROOM[t] * k;
    const at = search(r, 10 + i, (x, z) => hash(Math.round(x * 3), Math.round(z * 3), seed) + (t === 'pool' ? .1 * depth(P, x, z) : 0));
    if (at) put(t, at[0], at[1], r, { yaw: hash(seed, i, 93) * 2 * PI, a: k });
  });

  const herds = pen.animals.map(([breed, n], k) => {
    const { roam, reach } = BREEDS[breed];
    const own = roam + reach * .5;
    const spots = [];
    for (let i = 0; i < n; i++) {
      const at = search(own * .8, 40 + k * 20 + i, (x, z) => -hypot(x - hx, z - hz) * .4 + 4 * hash(i, k, seed), roam + WALL)
        || search(reach * .9, 40 + k * 20 + i, (x, z) => depth(P, x, z), reach * .8 + WALL * .6);
      if (!at) break;
      const tight = min(roam, depth(P, at[0], at[1]) - WALL * .6);
      taken.push({ x: at[0], z: at[1], r: own * .8 });
      spots.push([at[0], at[1], hash(seed + k, i, 94) * 2 * PI, max(0, tight)]);
    }
    return [breed, spots];
  });
  return { board, things, herds };
}
