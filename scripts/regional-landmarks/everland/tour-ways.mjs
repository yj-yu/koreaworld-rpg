// The ways of the four tours: two roads and two ropes. Speeds are ESTIMATES, but for Sky Cruise, which runs at up to 4 m/s
// (remontees-mecaniques.net, reportage 6294); here it goes a little slower, because its cabins stay on the rope round the wheels.
import { hypot } from './kit.mjs';
import { circuit } from './ropeway-lines.mjs';
import { safariRoad, valleyRoad } from './tour-routes.mjs';
import { rowsOf, wayWith } from './timetable.mjs';

/** A car on a rope hangs upright whatever the slope: only its heading stays */
const hanging = rows => ({ ...rows, q: rows.q.map(([, y, , w]) => { const l = hypot(y, w) || 1; return [0, y / l, 0, w / l]; }) });
const WIDE = { unit: 2 }, FAR = { unit: 4 }; // these ways reach further than 160 m from their anchor, so they are kept in steps of one or two centimetres

export const tourWays = () => [
  wayWith('safaribus', rowsOf(safariRoad().P, null, 2, true), { floor: 4.7, cap: 4.7, start: .5, brake: .5, pull: .3 }, WIDE),
  wayWith('boatvalley', rowsOf(valleyRoad().P, null, 2, true), { floor: 4.2, cap: 4.2, start: .5, brake: .5, pull: .3 }, WIDE),
  wayWith('skycruise', hanging(rowsOf(circuit('skycruise'), null, 1.5, true)), { floor: 3.4, cap: 3.4, start: .5, brake: .5 }, FAR),
  wayWith('humansky', hanging(rowsOf(circuit('humansky'), null, 1.5, true)), { floor: 2.2, cap: 2.2, start: .4, brake: .4 }, FAR),
];
