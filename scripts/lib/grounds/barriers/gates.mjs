// Gates for the yards that would be shut, see closed.mjs. A gate comes where the barrier is nearest to a road.
import { NOTE } from '../../../../public/grounds/barriers/format.js';
import { lengthOf } from '../shapes.mjs';
import { fromRoad } from './around.mjs';
import { rounded } from './clip.mjs';
import { along } from './lines.mjs';
import { createPieces, createWalk, shutHouses } from './closed.mjs';

const WIDE = 3.6;   // metres of a gate for a car, ESTIMATED
const LEAST = 1.5;  // metres of a piece that is worth keeping
const SEEN = 80;    // metres to a road
const DEPTHS = [1.6, 2.4]; // metres before and behind a gate that are looked at
const ROUNDS = 12;

const place = (P, from, to) => {
  const l = lengthOf(P);
  const inner = [];
  let at = 0;
  for (let i = 1; i < P.length - 1; i++) {
    at += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (at > from + .05 && at < to - .05) inner.push(P[i]);
  }
  return rounded([along(P, from / l), ...inner, along(P, to / l)]);
};

/** The piece without the metres round a place t along it */
function opened(piece, t) {
  const l = lengthOf(piece.points);
  const from = Math.max(0, Math.min(l - WIDE, t - WIDE / 2));
  const out = [];
  if (from >= LEAST) out.push({ ...piece, points: place(piece.points, 0, from), notes: piece.notes & ~NOTE.end | NOTE.end });
  if (l - from - WIDE >= LEAST) out.push({ ...piece, points: place(piece.points, from + WIDE, l), notes: piece.notes & ~NOTE.start | NOTE.start });
  return out;
}

/** The pieces round a yard */
function round(yard, pieces) {
  const near = new Set();
  for (let n = 0; n < yard.list.length; n += 2) {
    const [x, z] = [yard.list[n], yard.list[n + 1]];
    for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!yard.has(x + a, z + b)) for (const p of pieces.at(x + a, z + b, 2.5)) near.add(p);
  }
  return near;
}

/** The best place for a gate of a yard among the pieces round it: { piece, t }, or null if none has free ground behind */
function gateOf({ yard, house }, near, walk, around) {
  let best = null;
  for (const piece of near) {
    const l = lengthOf(piece.points);
    for (let t = Math.min(l / 2, 1); t < l; t += 1) {
      const [p, q] = [along(piece.points, Math.max(0, t - .3) / l), along(piece.points, Math.min(l, t + .3) / l)];
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const [x, z] = along(piece.points, t / l);
      const beside = e => [x - (q[1] - p[1]) / d * e, z + (q[0] - p[0]) / d * e];
      const leads = side => DEPTHS.some(e => yard.has(...beside(e * side))) && DEPTHS.some(e => walk.free(...beside(-e * side)) && !yard.has(...beside(-e * side)));
      if (!leads(1) && !leads(-1)) continue;
      let road = SEEN;
      for (const r of around.near('roads', x, z, SEEN)) road = Math.min(road, fromRoad(r, x, z));
      const cost = road + Math.hypot(house.x - x, house.z - z) / 100 + (t < WIDE / 2 || l - t < WIDE / 2 ? 2 : 0);
      if (!best || cost < best.cost) best = { cost, piece, t };
    }
  }
  return best;
}

/** { pieces, gates, taken }: taken counts pieces that go whole, because no gate in them leads anywhere (two walls side by side, a house behind) */
export function withGates(first, around) {
  let pieces = first;
  let ask = first; // the pieces whose yards are looked at: all, then those round the yards that were shut
  let [gates, taken] = [0, 0];
  for (let i = 0; i < ROUNDS && ask.length; i++) {
    const index = createPieces(pieces);
    const walk = createWalk(around, index);
    const cuts = new Map();
    const again = new Set();
    for (const found of shutHouses(ask, walk, around)) {
      const near = round(found.yard, index);
      const gate = gateOf(found, near, walk, around);
      if (gate && !cuts.has(gate.piece)) {
        cuts.set(gate.piece, opened(gate.piece, gate.t));
        gates++;
      } else if (!gate) {
        const [piece] = near;
        if (piece && !cuts.has(piece)) {
          cuts.set(piece, []);
          taken++;
        }
      }
      near.forEach(p => again.add(p));
    }
    pieces = pieces.flatMap(p => cuts.get(p) || [p]);
    ask = [...again].flatMap(p => cuts.get(p) || [p]);
  }
  return { pieces, gates, taken };
}
