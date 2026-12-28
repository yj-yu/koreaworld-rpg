// All rides of the park as plain functions of the seconds since the start of a run, so everybody sees the same ride at the same time.
import { STAY } from './hours.js';
import { add, spin, mul, about, turns } from './turns.js';
import { TURNING } from './turning.js';
import { WAYS, partOf, reach, onWay } from './ways.js';
import { RIDES, KINDS, base, runOf } from './list.js';

/**
 * @param ways { name: { rows: Float32Array of [x, y, z, qx, qy, qz, qw] every `step` metres, n, step, closed, back, times: Float32Array } }
 * @param feet height of the ground under the canopies, { part: metres from the anchor }
 * `back`: the times go once round and then the same way backwards.
 */
export function createPark(ways, feet = {}) {
  const LENGTH = {}, seats = {}, at = {};
  for (const kind of KINDS) {
    const b = base(kind), R = TURNING[b], W = WAYS[b]; at[kind] = (R || W).at;
    if (R) { LENGTH[kind] = R.T; seats[kind] = R.seats; continue; }
    const w = ways[W.way || b]; LENGTH[kind] = w.times[w.times.length - 1]; seats[kind] = []; for (let c = W.first || 0; c < W.cars; c++) seats[kind].push(...W.seats(partOf(b, runOf(kind), c)).map(s => ({ ...s, car: c })));
  }
  function place(kind, t, c) { const W = WAYS[base(kind)], w = ways[W.way || base(kind)], u = reach(w, t), o = onWay(w, (w.back && u > w.n ? 2 * w.n - u : u) - c * (W.spread ? w.n / W.cars : (W.gap || 0) / w.step)); if (W.drift) o.q = mul(o.q, about(turns(t, LENGTH[kind], W.drift, 6))); return o; }
  /** { part: { p, q } } of a ride t seconds into its run, from the anchor of its model */
  function pose(kind, t) { const R = TURNING[base(kind)]; if (R) { const o = R.pose(t); if (R.foot) for (const k in o) o[k].p = add(o[k].p, [0, feet[k] || 0, 0]); return o; } const W = WAYS[base(kind)], o = {}; for (let c = 0; c < W.cars; c++) o[partOf(base(kind), runOf(kind), c)] = place(kind, t, c); return o; }
  /** seat i: its place and turning, facing the rider's front (+z) */
  function seat(kind, i, t, all = null) { const s = seats[kind][i], o = all ? all[s.part] : s.car != null ? place(kind, t, s.car) : pose(kind, t)[s.part]; return { p: add(o.p, spin(o.q, s.p)), q: mul(o.q, s.q) }; }
  /** where people get on, from the anchor of the model */
  const gate = Object.fromEntries(RIDES.map(r => [r.name, r.gate === 'start' ? [0, 2].map(i => place(r.kinds[0], 0, 0).p[i]) : r.gate]));
  const group = Object.fromEntries(RIDES.flatMap((r, g) => r.kinds.map((k, i) => [k, [g, i, r.kinds.length]])));
  /** Where a ride is in its day: { on, t } seconds into the run, or { on: false, left } seconds until the next one. Boats of one ride leave in turn. */
  function stage(kind, now) { const D = LENGTH[kind] + STAY, [g, i, n] = group[kind], u = (((now + g * 37 + D * i / n) % D) + D) % D; return u < STAY ? { on: false, t: 0, left: STAY - u } : { on: true, t: u - STAY, left: D - u }; }

  return { LENGTH, seats, at, gate, pose, seat, stage, isWay: kind => !!WAYS[base(kind)] };
}
