// Lights at the ends of breakwaters. South Korea belongs to region B of the IALA buoyage (해양수산부, 항로표지 기능 및 규격에 관한 기준): who comes in from the sea has red
// lights on the right (starboard) and green ones on the left (port). The towers on the right are red, those on the left mostly white, as the list of
// Korean lights by R. Rowlett has them (ibiblio.org/lighthouse/krbuss.htm). 814 breakwaters of the country have one (doi.org/10.5394/KINPR.2021.45.6.306).
//   ESTIMATED: which ends carry one, and the way in, read from which side of the breakwater is sheltered and from where the other end of the entrance lies.
import { RED, WHITE } from '../../../../public/grounds/shore/lights.js';
import { headings, middleOf, widthOf } from './axis.mjs';

const BACK = 2;      // metres from the end
const APART = 45;    // metres between two lights
const PAIR = 320;    // metres of the widest entrance between two ends
const LEAST = { long: 60, wide: 3.2 };
const CALM = .75;    // the lee has at most this share of the open water of the weather side
const LIT = new Set(['units', 'stone', 'caisson', 'detached']);
const HARBOUR = new Set(['units', 'stone', 'caisson', 'quay', 'trestle']);
const ROADSTEAD = 300; // metres to a harbour within which a breakwater off the shore belongs to it. Many others only keep the sand of a beach

/** runs: { form, long, stations (dense, with tops), ends: [free tail, free head], open: [left, right], port, look, taken(x, z) } */
export function lightsOf(runs, near) {
  const ends = [];
  const harbour = runs.filter(r => HARBOUR.has(r.form)).flatMap(r => [0, r.stations.length - 1].map(i => middleOf(r.stations[i])));
  const guards = run => run.port || harbour.some(([x, z]) => Math.abs(x - run.stations[0][0]) < 2000 && run.stations.some(s => Math.hypot(s[0] - x, s[1] - z) < ROADSTEAD));
  for (const run of runs) {
    if (!LIT.has(run.form) || run.river || run.long < LEAST.long || (run.form === 'detached' && (run.long < 2 * LEAST.long || !guards(run)))) continue;
    [0, 1].forEach(end => {
      if (!run.ends[end]) return;
      const i = end ? run.stations.length - 1 : 0;
      const back = Math.min(run.stations.length - 1, 2);
      const s = run.stations[end ? i - back : back];
      if (widthOf(s) < LEAST.wide) return;
      const D = headings(run.stations.map(middleOf), 4)[i];
      const out = end ? D : [-D[0], -D[1]];
      const tip = middleOf(run.stations[i]);
      const at = [tip[0] - out[0] * BACK, tip[1] - out[1] * BACK];
      const [left, right] = end ? run.open : [run.open[1], run.open[0]]; // to whoever walks out
      ends.push({ run, at, tip, out, left, right, top: s[4], root: middleOf(run.stations[end ? 0 : run.stations.length - 1]) });
    });
  }
  ends.sort((a, b) => b.run.long - a.run.long || a.at[0] - b.at[0]);
  const kept = [];
  for (const e of ends) if (!kept.some(o => Math.hypot(o.at[0] - e.at[0], o.at[1] - e.at[1]) < APART) && !near(...e.at)) kept.push(e);
  for (const e of kept) {
    // the other end of the entrance: the nearest one of another run
    const other = kept.filter(o => o.run !== e.run && Math.hypot(o.tip[0] - e.tip[0], o.tip[1] - e.tip[1]) < PAIR)
      .sort((a, b) => Math.hypot(a.tip[0] - e.tip[0], a.tip[1] - e.tip[1]) - Math.hypot(b.tip[0] - e.tip[0], b.tip[1] - e.tip[1]))[0];
    if (other) {
      // in lies the side of the line between both ends on which their roots are
      const [ax, az] = [other.tip[0] - e.tip[0], other.tip[1] - e.tip[1]];
      const side = o => (o.root[0] - e.tip[0]) * -az + (o.root[1] - e.tip[1]) * ax;
      const [a, b] = [side(e), side(other)];
      if (a * b > 0) { // [-az, ax] points to the right of the way from this end to the other one
        e.paired = other;
        e.starboard = a > 0; // whoever goes in has the other end on the left then
      }
    }
    if (e.starboard === undefined) {
      const [calm, rough] = [Math.min(e.left, e.right), Math.max(e.left, e.right)];
      if (calm > CALM * rough && !e.run.port) continue; // no shelter, no harbour: no light
      e.starboard = e.right < e.left; // the way in runs along the calm side towards the land
    }
  }
  return kept.filter(e => e.starboard !== undefined).map(e => ({
    kind: 'light', x: e.at[0], z: e.at[1], yaw: Math.atan2(e.out[0], e.out[1]), top: e.top, water: 0, look: (e.run.look >> 2) % 32 * 2 + (e.starboard ? RED : WHITE), paired: e.paired, of: e,
  }));
}
