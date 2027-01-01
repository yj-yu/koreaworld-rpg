// Right and wrong signals of a street graph, counted against the lamps of the survey and not against the packs made from them.
import { buckets } from './grid.mjs';
import { isVehicle } from './lamps.mjs';
import { AT_GRADE, EXPRESSWAY, readRows } from './rows.mjs';

const REACH = 45;  // a lamp of the junction hangs this near its middle (m)
const LANE = 16;   // the light stands on or beside a surveyed lane

// Lamps for cars and surveyed ground of a box, straight from the survey
export function surveyTruth(reader, [x0, z0, x1, z1]) {
  const lamps = buckets(REACH), lanes = buckets(LANE), wanted = b => b[2] > x0 && b[0] < x1 && b[3] > z0 && b[1] < z1;
  readRows(reader, {
    C1(q) { if (isVehicle(q.type)) lamps.add(q.x, q.z, [q.x, q.z]); },
    A2(l) {
      if (l.road !== AT_GRADE || l.rank === EXPRESSWAY) return;
      for (const P of l.paths) for (let i = 1; i < P.length; i++) {
        const [ax, az] = P[i - 1], [bx, bz] = P[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 8));
        for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (x > x0 && x < x1 && z > z0 && z < z1) lanes.add(x, z, [x, z]); }
      }
    },
  }, wanted);
  const near = (B, x, z, r) => { for (const [a, b] of B.near(x, z, r)) if (Math.hypot(a - x, b - z) < r) return true; return false; };
  return { lamp: (x, z, r = REACH) => near(lamps, x, z, r), lane: (x, z) => near(lanes, x, z, LANE) };
}

// lights: [x, z, ...] of the graph, surveyed: junctions of survey.mjs. Only those within r of the middle count.
export function score(lights, surveyed, truth, [x, z], r) {
  const here = (a, b) => Math.hypot(a - x, b - z) < r, L = lights.filter(l => here(l[0], l[1])), J = surveyed.filter(j => !j.flash && here(j.x, j.z));
  const right = L.filter(l => truth.lamp(l[0], l[1])), rest = L.filter(l => !truth.lamp(l[0], l[1]) && !l.fx);
  const missing = J.filter(j => !lights.some(l => Math.hypot(l[0] - j.x, l[1] - j.z) < REACH));
  return { lights: L.length, right: right.length, wrong: rest.filter(l => truth.lane(l[0], l[1])).length, unknown: rest.filter(l => !truth.lane(l[0], l[1])).length, surveyed: J.length, missing: missing.length, gaps: missing };
}
