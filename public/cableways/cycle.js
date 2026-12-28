// Where every cabin of a line is at a moment, the same for everyone who looks. Two cabins that pull each other and a loop of fifty are one rule:
// a cabin rides each section, stands or creeps through the station, and comes back; the others do the same, evenly behind it. Pure.
import { progress, EASE } from '../sites/namsan-cable-rules.js';

export const STAND = { gondola: 40, jig: 60 }; // seconds in a station: half a turn round the wheel at a walk, or doors open. Estimates

/** seconds of one way over all sections: as published, or by the speed on the rope */
export const rideTime = line => (line.minutes ? line.minutes * 60 : line.length / line.speed + EASE);

/** lengths: metres of the sections. Phases of one round: { t0, t1, leg, dir, ride } or { t0, t1, at, dir } in a station */
export function createCycle(line, lengths) {
  const whole = lengths.reduce((a, b) => a + b, 0), n = lengths.length, phases = [];
  const all = rideTime(line), jig = line.kind === 'jig'; let t = 0;
  let stand = STAND[line.kind];
  if (jig && line.every) stand = Math.max(stand, line.every * 30 - all); // the published interval is that of a whole round, up and down
  const push = (long, o) => { phases.push({ t0: t, t1: t + long, ...o }); t += long; };
  const middle = (n - 1) * stand;
  for (const dir of [1, -1]) for (let i = 0; i < n; i++) {
    const leg = dir > 0 ? i : n - 1 - i;
    push(stand, { at: dir > 0 ? leg : leg + 1, dir, ride: false });
    push((all - (jig ? 0 : middle)) * lengths[leg] / whole, { leg, dir, ride: true });
  }
  const C = {
    round: t, phases, stand, count: line.cabins, gap: t / line.cabins,
    /** cabin i at T seconds -> out.leg, k (0 to 1 from the lower end), dir, ride, at (station), t (seconds into the phase), left */
    at(T, i, out = {}) {
      let q = (T + i * C.gap) % t; if (q < 0) q += t;
      let p = 0; while (p < phases.length - 1 && q >= phases[p].t1) p++;
      const f = phases[p], long = f.t1 - f.t0; out.i = i; out.dir = f.dir; out.ride = f.ride; out.t = q - f.t0; out.left = f.t1 - q; out.long = long; out.phase = p;
      if (f.ride) { const k = progress(out.t, long); out.leg = f.leg; out.k = f.dir > 0 ? k : 1 - k; out.at = -1; }
      else { out.at = f.at; out.leg = Math.min(n - 1, f.at); out.k = f.at > out.leg ? 1 : 0; }
      return out;
    },
    /** the cabin that leaves station `at` next in direction dir (0: any) with more than `least` seconds left at the platform, or arrives soonest */
    next(T, at, dir, want = () => true, least = 6) {
      let best = null;
      for (let i = 0; i < line.cabins; i++) {
        if (!want(i)) continue;
        for (let p = 0; p < phases.length; p++) {
          const f = phases[p]; if (f.ride || f.at !== at || dir && departs(f, n) !== dir) continue;
          let q = (T + i * C.gap) % t; if (q < 0) q += t;
          const here = q >= f.t0 && q < f.t1 - least, wait = here ? 0 : (f.t0 - q + t) % t;
          if (!best || wait < best.wait) best = { i, wait, dir: departs(f, n) };
        }
      }
      return best;
    },
  };
  return C;
}
/** the way a cabin leaves the station of a phase: at the ends it turns back */
const departs = (f, n) => (f.at === 0 ? 1 : f.at === n ? -1 : f.dir);
/** glass floors are spread evenly over the loop */
export const isGlass = (line, i) => line.glass > 0 && Math.floor((i + 1) * line.glass / line.cabins) > Math.floor(i * line.glass / line.cabins);
