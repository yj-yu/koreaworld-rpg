// Timetable and movement of the coastal ferries (public/harbours/runtime.js). Pure functions, checked by tests/harbours.mjs.
// Every line has two boats, one at each harbour. Both sail at the same moment, go out to sea, and there the voyage is cut short: the boat
// that left A comes in at B and the other way round. So each harbour always has one boat of its own (a place of port-boats.bin), and a
// passenger changes from one to the other at sea without noticing. The clock is the shared service clock, so all players see the same boat.
// The speeds, the time at the quay and the frequency are estimates made to fit play; the real sailing time is only told to the player.
import { LANES } from './lanes.js';
import { PORTS, LINES } from './ports.js';
const { sin, cos, hypot, atan2, min, max, sqrt, PI, floor, ceil } = Math;

// at the quay STAY s; the gangway is out from OUT s after docking until IN s before sailing; ticket holders board until then
export const STAY = 120, OUT = 6, IN = 9;
// m/s, m/s2, sideways m/s, astern m/s, rad/s; the cruise ship is slower to start and to swing (quicker than a real one, to fit play)
const MOVE = { ferry: { VMAX: 13.5, ACC: 0.32, SIDE: 1.3, ASTERN: 2.6, SPIN: 0.085 }, cruise: { VMAX: 11, ACC: 0.16, SIDE: 1.6, ASTERN: 4, SPIN: 0.03 } };
const ease = t => t * t * (3 - 2 * t), c01 = v => max(0, min(1, v)), wrap = a => atan2(sin(a), cos(a));

/** The way out of a port: at(t) from 0 (berth) to T (out at sea) gives { x, z, out: heading when leaving, back: heading when coming in, v } */
export function wayOut(id) {
  const { VMAX, ACC, SIDE, ASTERN, SPIN } = MOVE[PORTS[id].ship || 'ferry'], L = LANES[id], [cx, cz] = PORTS[id].at, f = L.f, fx = sin(f), fz = cos(f);
  // off the quay: away from the shore side of the baked hull; f may be that hull turned end for end
  const [px, pz] = L.path, sx = px - cx + fx * L.run, sz = pz - cz + fz * L.run;
  const n = L.path.length / 2, cum = [0]; for (let k = 1; k < n; k++) cum.push(cum[k - 1] + hypot(L.path[2 * k] - L.path[2 * k - 2], L.path[2 * k + 1] - L.path[2 * k - 1]));
  const len = cum[n - 1], at = s => { s = max(0, min(len, s)); let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; } const q = (s - cum[lo]) / (cum[hi] - cum[lo] || 1); return [L.path[2 * lo] + (L.path[2 * hi] - L.path[2 * lo]) * q, L.path[2 * lo + 1] + (L.path[2 * hi + 1] - L.path[2 * lo + 1]) * q]; };
  const bow = PORTS[id].ship ? 60 : 18, dir = s => { const a = at(s - bow), b = at(s + bow); return atan2(b[0] - a[0], b[1] - a[1]); };
  const d0 = dir(0), turn = wrap(d0 - f), back = wrap(d0 + PI - f);
  // four legs: sideways, astern, swing round, ahead
  const t1 = hypot(sx, sz) / SIDE * 1.5, t2 = t1 + L.run / ASTERN * 1.5, t3 = t2 + max(4, PI / 2 / SPIN * max(Math.abs(turn), Math.abs(back)) / PI * 1.5 * 2);
  const ta = VMAX / ACC, sa = VMAX * ta / 2, T = t3 + (len > sa ? ta + (len - sa) / VMAX : sqrt(2 * len / ACC));
  return { T, len, shore: L.shore, f, at(t) {
    t = max(0, min(T, t));
    const a = ease(c01(t / t1)), b = t2 > t1 ? ease(c01((t - t1) / (t2 - t1))) : 1, r = ease(c01((t - t2) / (t3 - t2)));
    if (t < t3) return { x: cx + sx * a - fx * L.run * b, z: cz + sz * a - fz * L.run * b, out: f + turn * r, back: f + back * r, v: 0 };
    const u = t - t3, s = u < ta ? ACC * u * u / 2 : sa + VMAX * (u - ta), [x, z] = at(s), d = dir(s); return { x, z, out: d, back: d + PI, v: min(VMAX, ACC * u) };
  } };
}

/** The lines with their ways out: { ...line, i, ways: [at a, at b], T, P, shift } */
export const lines = LINES.filter(l => LANES[l.a] && LANES[l.b]).map((l, i) => {
  const ways = [wayOut(l.a), wayOut(l.b)], T = max(ways[0].T, ways[1].T);
  return { ...l, i, ways, T, P: STAY + 2 * T, shift: i * 137 };
});

/** Where line l is at clock s (seconds): { n: sailing number, u: seconds into the cycle, stage: 'quay' | 'out' | 'in', left: seconds to sailing, open: gangway out } */
export function stateAt(l, s) {
  const t = s - l.shift, n = floor(t / l.P), u = t - n * l.P;
  const stage = u < STAY ? 'quay' : u < STAY + l.T ? 'out' : 'in';
  return { n, u, stage, left: (stage === 'quay' ? 0 : l.P) + STAY - u, open: u > OUT && u < STAY - IN, sea: stage === 'out' ? STAY + l.T - u : 0, land: l.P - u };
}
// The three-second descent ends when boarding starts. Opening the gate
// first would admit a ticket holder onto a ramp without a walkable floor.
// Use the sailing clock, including when a client streams in mid-cycle.
export function gangwayLift(st, on) {
  return on && st.stage === 'quay' ? c01(max(OUT - st.u, IN - st.left) / 3) : 1;
}

/** Pose of the boat that belongs to end e (0 or 1) in state st: { x, z, yaw, v } */
export function poseAt(l, e, st) {
  const w = l.ways[e], k = w.T / l.T; // the shorter way out is sailed a little slower, so both boats arrive together
  if (st.stage === 'quay') { const p = w.at(0); return { x: p.x, z: p.z, yaw: w.f, v: 0 }; }
  if (st.stage === 'out') { const p = w.at((st.u - STAY) * k); return { x: p.x, z: p.z, yaw: p.out, v: p.v * k }; }
  const p = w.at((l.P - st.u) * k); return { x: p.x, z: p.z, yaw: p.back, v: p.v * k };
}
/** Time of day of clock s in Korea, HH:MM */
export const hhmm = s => new Date((s + 9 * 3600) * 1000).toISOString().slice(11, 16);
