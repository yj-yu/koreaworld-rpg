// The course of a line on the ground: straight sections between its stations, the rope over them, and the place of a cabin. Pure but for the
// ground that it is given.
import { track } from '../sites/namsan-cable-rules.js';
import { planTowers } from './towers.js';

export const DOCK = 7, GAUGE = { gondola: 2.6, jig: 3.4 }, HANG = { gondola: 4.4, jig: 6 }; // metres: middle of a station to where the cabins stand, middle to track, floor to rope. Estimates

/** xz(lat, lon), ground(x, z), wet(x, z). Call plan() again when the ground has changed */
export function createLine(line, xz, ground, wet) {
  const at = line.ends.map(e => { const [x, z] = xz(...e.at); return { x, z, deck: e.deck, end: e }; }), gauge = GAUGE[line.kind], hang = HANG[line.kind];
  const legs = at.slice(1).map((b, i) => {
    const a = at[i], long = Math.hypot(b.x - a.x, b.z - a.z), u = (b.x - a.x) / long, v = (b.z - a.z) / long;
    return { a, b, u, v, yaw: Math.atan2(u, v), x: a.x + u * DOCK, z: a.z + v * DOCK, length: long - 2 * DOCK, sup: null };
  });
  /** at a walk through a station on the way, from the end of one section to the start of the next */
  function through(c, out) {
    const p = legs[c.at - 1], q = legs[c.at], f = c.t / c.long, g = c.dir > 0 ? f : 1 - f, side = c.dir > 0 ? -gauge : gauge;
    const x0 = p.x + p.u * p.length + p.v * side, z0 = p.z + p.v * p.length - p.u * side, x1 = q.x + q.v * side, z1 = q.z - q.u * side, turn = Math.atan2(Math.sin(q.yaw - p.yaw), Math.cos(q.yaw - p.yaw));
    out.x = x0 + (x1 - x0) * g; out.z = z0 + (z1 - z0) * g; out.y = at[c.at].floor + hang; out.yaw = p.yaw + turn * g + (c.dir > 0 ? 0 : Math.PI); out.s = 0; return out;
  }
  const O = {
    line, at, legs, gauge, hang, length: legs.reduce((s, l) => s + l.length, 0),
    /** heights that the towers were planned on: another number means that better ground has come */
    probe() { let s = 0; for (const p of at) s += ground(p.x, p.z); for (const l of legs) for (const q of l.sup || []) s += ground(l.x + l.u * q[0], l.z + l.v * q[0]); return s; },
    plan() {
      for (const p of at) { p.y = ground(p.x, p.z); p.floor = p.y + p.deck; }
      for (const l of legs) l.sup = planTowers(l.length, l.a.floor + hang, l.b.floor + hang, s => ground(l.x + l.u * s, l.z + l.v * s), s => wet(l.x + l.u * s, l.z + l.v * s), hang, { towers: line.towers, tall: l === legs.at(-1) ? line.tall : 0 }); // the published tallest one belongs to the crossing
      O.sum = O.probe(); return O;
    },
    ropeY: (leg, s) => track(legs[leg].sup, s),
    /** the rope clamp of a cabin as the cycle gives it. side: metres to the left of the way up */
    place(c, out = {}) {
      const l = legs[c.leg], s = l.length * c.k; let side = c.dir > 0 ? -gauge : gauge, along = s, yaw = l.yaw + (c.dir > 0 ? 0 : Math.PI);
      if (line.kind === 'jig') { side = c.i ? gauge : -gauge; yaw = l.yaw; }
      else if (!c.ride && (c.at === 0 || c.at === legs.length)) { // round the wheel, away from the line
        const f = Math.PI * c.t / c.long, up = c.at === 0; side = (up ? 1 : -1) * gauge * Math.cos(f); along += (up ? -1 : 1) * gauge * Math.sin(f); yaw = l.yaw + (up ? Math.PI + f : f);
      } else if (!c.ride) return through(c, out);
      out.x = l.x + l.u * along + l.v * side; out.z = l.z + l.v * along - l.u * side; out.y = O.ropeY(c.leg, Math.max(0, Math.min(l.length, s))); out.yaw = yaw; out.s = s; return out;
    },
  };
  return O;
}
