// The spillway of a rockfill dam: water must never run over the rock, so it goes round the end of the crest. A sill with gates (or an open sill) on the abutment,
//   and an open concrete chute that follows the hillside down to the river.
//   Banks are documented where the data says left or right. ESTIMATED: which bank otherwise (the one where the hill needs the least digging), its exact place, the
//   walls 5 m high, its lean towards the river, five bays of 9 m where no gates are published. The ground of the game cannot be dug, so the floor lies on it wherever the hill is higher.
import { tint } from '../nature/kit.js';
import { DARK, PALE, face, pour } from './palette.js';
import { gateRow } from './gravity.js';
import { sideWall } from './sidewall.js';

const { max, min, ceil } = Math;
const STEP = 14;
const WALL = 5;

/** Floor of a chute that leaves the crest line at s and drifts lean metres towards the middle of the valley for every metre downstream: points
 *  [d, y, aside], falling all the way, and the metres that would have to be dug at the worst place */
export function chuteFloor(surface, s, half, sill, lean, long) {
  const n = ceil(long / STEP);
  const path = [];
  for (let i = 0; i <= n; i++) {
    const d = 8 + long * i / n;
    const aside = lean * max(0, d - 20);
    path.push([d, max(...[-half, 0, half].map(o => surface(s + aside + o, d))) + .6, aside]);
  }
  let floor = -Infinity;
  let dig = 0;
  for (let i = n; i >= 0; i--) { // from the river upwards
    floor = max(floor, path[i][1]);
    dig = max(dig, floor - (sill - 1));
    path[i][1] = min(floor, sill - 1 - i * .25);
  }
  return { path, dig };
}

function choose(work, fit, axis, rock, half, sill) {
  const { L } = axis;
  const surface = (s, d) => (s > 0 && s < L && d < rock.toe(s) ? rock.at(s, d) : fit.ground(s, d));
  const ends = { left: [L], right: [0], side: [0, L], free: [0, L] }[work.spill];
  const long = min(420, max(60, (sill - fit.down) * 2.6));
  let best = null;
  for (const end of ends) for (const inward of [0, .5, 1, 1.5]) for (const lean of [0, .2, .4, .6, .8]) {
    const side = end ? 1 : -1;
    const s = end + side * (half + 4 - inward * half);
    const { path, dig } = chuteFloor(surface, s, half, sill, -side * lean, long);
    const cost = dig * 1.5 + max(0, path.at(-1)[1] - fit.down - 3); // it should end at the river, not up on the hill
    if (!best || cost < best.cost - .5) best = { s, path, cost };
  }
  return best;
}

/** Builds the chute. Returns the outlets, all with the path of the water */
export function* chute(S, { fit, axis, work, rock }) {
  const open = !work.gates;
  const bays = work.gates || [{ n: work.spill === 'free' ? 1 : 5, w: work.spill === 'free' ? 45 : 9, h: 3, kind: null }];
  const row = gateRow(work.weirWidth ? [{ n: 5, w: work.weirWidth / 5 - 2, h: 6, kind: null }] : bays, 1e4);
  const half = (row.to - row.from) / 2;
  const { water } = fit;
  const high = min(row.list[0].h, (fit.crest - fit.down) * .5);
  const sill = min(open ? water : water - high + .5, fit.crest - 2.5);
  const { s, path } = choose(work, fit, axis, rock, half, sill);
  const shift = s - (row.from + row.to) / 2;
  path.forEach((p, i) => p.push(1 - .2 * min(1, i / path.length * 2))); // it narrows a little on the way down
  const at = (o, d, y) => { const [x, z] = axis.local(s + o, d); return [x, y, z]; };
  const down = (() => { const [x0, z0] = axis.local(s); const [x1, z1] = axis.local(s, 1); return [x1 - x0, 1, z1 - z0]; })();
  for (let i = 0; i + 1 < path.length; i++) {
    const [[d0, y0, a0, k0], [d1, y1, a1, k1]] = [path[i], path[i + 1]];
    const [w0, w1] = [half * k0, half * k1];
    for (let k = -2; k < 2; k++) {
      face(S, [at(a0 + k * w0 / 2, d0, y0), at(a0 + (k + 1) * w0 / 2, d0, y0), at(a1 + (k + 1) * w1 / 2, d1, y1), at(a1 + k * w1 / 2, d1, y1)], down, tint(DARK, 1.05 + .1 * ((i + k + 2) % 2)));
    }
    if (i % 6 === 5) yield;
  }
  for (const e of [-1, 1]) sideWall(S, axis, path, { centre: s, half, e, high: WALL });
  yield;
  const outlets = row.list.map(g => ({ ...g, full: g.h, s: g.s + shift, h: high, sill, d: 0, path: [[-3, sill - 1.2], [0, sill], [4, sill - .4], ...path] }));
  for (const { s: a, w } of outlets) {
    const wide = w / 2 + row.pier / 2;
    const line = [[-5, sill - 2.5], [-1, sill], [2, sill - .1], [8, path[0][1]]];
    for (let j = 0; j + 1 < line.length; j++) {
      const p = (o, [d, y]) => { const [x, z] = axis.local(a + o, d); return [x, y, z]; };
      face(S, [p(-wide, line[j]), p(wide, line[j]), p(wide, line[j + 1]), p(-wide, line[j + 1])], [0, 1, 0], tint(DARK, 1.2));
    }
  }
  for (let i = 0; i <= outlets.length; i++) {
    const g = outlets[min(i, outlets.length - 1)];
    const p = g.s + (i < outlets.length ? -1 : 1) * (g.w / 2 + row.pier / 2);
    const [x, z] = axis.local(p);
    S.at(x, 0, z, axis.yaw(p));
    S.box(0, sill - 8, 0, row.pier, fit.crest - .6 - sill + 8, 14, pour(i, 8), { top: PALE });
    if (!open) S.box(0, fit.crest, 2.4, row.pier * .8, 3, 3.2, PALE);
  }
  const [x, z] = axis.local(s);
  S.at(x, 0, z, axis.yaw(s)).box(0, fit.crest - .8, 0, half * 2, .8, 7, pour(1, 8), { bottom: true });
  return outlets;
}
