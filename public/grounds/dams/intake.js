// How the water is taken out for the fields: small reservoirs have a sluice on the slope (사통), a channel of concrete with a round lid at every step, opened from the top as
//   the lake falls. Large ones have a tower in the lake (취수탑) with gates at several depths and a bridge from the crest.
// ESTIMATED: which of them a lake has (by its area and height), place, size and colour.
import { tint } from '../../nature/kit.js';
import { blockRound } from '../stand.js';
import { CONCRETE, DARK, GLASS, PALE, STEEL, gateColour } from './colours.js';
import { footOf } from './ground.js';

const WATER = 3;

export function* intake(part, env, out) {
  const { dam } = part;
  const { f, fit, edge, slope, y } = footOf(part, env, -1);
  const { far, near } = out;
  const [w, last] = [1.5, Math.min(dam.freeboard + 1.1, edge.y - fit.water + 1.1) * slope];
  if (last < 2) return;
  f.zero(far);
  f.zero(near);
  const v = d => edge.v - d;
  const n = Math.max(2, Math.round(last / 1.6));
  for (let k = 0; k < n; k++) {
    // steps of the channel down the slope, half sunk into it
    const [a, b] = [last * k / n, last * (k + 1) / n];
    const top = Math.max(y(v(a)), y(v(b))) + .18;
    far.box(0, top - .9, v((a + b) / 2), w, .9, b - a, tint(CONCRETE, k % 2 ? .95 : 1.02));
    near.bar([0, top, v((a + b) / 2)], [0, top + .1, v((a + b) / 2)], .34, .34, 10, DARK, 1);
    near.bar([.5, top, v(b)], [.5, top + .35, v(a)], .025, .025, 4, STEEL);
  }
  yield;
  // the stand with hand wheels at the top
  const at = v(-.9);
  far.box(0, edge.y - .2, at, 2, .5, 1.6, CONCRETE, { top: PALE });
  for (const e of [-.5, .5]) {
    near.bar([e, edge.y + .3, at], [e, edge.y + 1.15, at], .07, .05, 6, gateColour(dam.look));
    near.bar([e, edge.y + 1.12, at], [e, edge.y + 1.18, at], .3, .3, 12, tint(gateColour(dam.look), .8), 2);
  }
  blockRound(f, out, 0, at, 1.1, edge.y + 1);
}

export function* tower(part, env, out) {
  const { dam } = part;
  const { f, fit, edge } = footOf(part, env, -1);
  const { far, near } = out;
  if (env.cover(part.x, part.z) !== WATER) return;
  const r = dam.town || dam.freeboard > 3 ? 2.6 : 1.9;
  const deck = edge.y + .25;
  const foot = f.ground(0, 0) - .3;
  f.zero(far);
  f.zero(near);
  far.bar([0, foot, 0], [0, deck, 0], r, r, 12, tint(CONCRETE, .98));
  far.bar([0, deck, 0], [0, deck + .3, 0], r + .8, r + .8, 12, PALE, 2);
  // the gate house
  far.bar([0, deck + .3, 0], [0, deck + 3.1, 0], r * .92, r * .92, 8, tint(PALE, 1.03));
  far.bar([0, deck + 3.1, 0], [0, deck + 4.2, 0], r * 1.15, .15, 8, tint(gateColour(dam.look), .9), 1);
  far.bar([0, deck + 3.08, 0], [0, deck + 3.1, 0], r * 1.15, r * 1.15, 8, DARK, 2);
  for (let k = 0; k < 8; k += 2) {
    const a = (k + .5) / 8 * 2 * Math.PI;
    near.at(...toWorld(f, r * .88 * Math.sin(a), deck + 1.4, r * .88 * Math.cos(a)), part.yaw + a).box(0, 0, 0, .9, 1, .06, GLASS);
  }
  yield;
  // the bridge from the crest, on one pier where it is long
  const [v0, v1] = [r * .8, edge.v + .3];
  const long = v1 - v0;
  const middle = (v0 + v1) / 2;
  f.zero(far);
  f.zero(near);
  far.box(0, deck - .3, middle, 1.6, .55, long, tint(PALE, .92), { bottom: true, top: PALE });
  if (long > 14) far.box(0, f.ground(0, middle) - .3, middle, .9, deck - .3 - f.ground(0, middle) + .3, .9, CONCRETE);
  for (const e of [-1, 1]) {
    far.box(e * .74, deck + 1.25, middle, .06, .06, long, STEEL, { bottom: true });
    near.box(e * .74, deck + .75, middle, .05, .05, long, STEEL, { bottom: true });
    const n = Math.max(2, Math.round(long / 1.8));
    for (let k = 0; k <= n; k++) near.box(e * .74, deck + .2, v0 + long * k / n, .06, 1.08, .06, STEEL);
  }
  // a gate keeps visitors off the bridge
  far.box(0, deck + .25, v1 - .3, 1.5, 1.7, .07, gateColour(dam.look), { bottom: true });
  const [x, z] = f.world(0, v1);
  out.path(x, z, deck + .25, part.yaw + Math.PI / 2, [[0, 0], [long / 2, 0], [long, 0]], .75);
  blockRound(f, out, 0, 0, r, deck + 3);
}

function toWorld(f, u, y, v) {
  const [x, z] = f.world(u, v);
  return [x, y, z];
}
