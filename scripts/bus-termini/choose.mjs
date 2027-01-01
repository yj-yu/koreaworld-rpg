// The free ground beside a stop that could be the place where its buses turn or stand. ESTIMATED: the map tiles do not know which ground it is.
//   A rectangle along a street near the stop, on built-up ground, bare soil or grass, at least HARD of it built-up or bare, clear of streets, buildings, railways,
//   water, parked cars and village things (scripts/rural-works/land.mjs). A smaller size is taken when it lies STEP metres nearer. None within REACH: no place.
//   The front looks at the street, and the way in crosses nothing but its verge.
import { inPoly, nearRail } from '../lib/korea-cells.mjs';
import { builtUp, isWet, kerbs, pavement } from '../lib/country/town-ground.mjs';
import { buildings, survey, yard } from '../rural-works/land.mjs';

/** Width along the street by depth, the largest first */
export const SIZES = {
  terminus: [[30, 24], [26, 20], [22, 17], [18, 14], [15, 11]],
  depot: [[66, 44], [52, 36], [42, 30]],
  service: [[36, 28], [30, 24]],
};
export const REACH = { terminus: 60, depot: 150, service: 180 };
export const HARD = { terminus: .4, depot: .6, service: .6 };
const STEP = { terminus: 9, depot: 25, service: 25 };
const EDGE = 2.6;           // metres from the pavement to the front, as wide as the margin survey() keeps
const BACK = [0, 4, 8];     // and farther from the street where something stands at its side
/** Buildings within 80 m round the end of a village line at most: more are the streets of a town */
export const CROWD = 45;
/** and from this many on the pad is concrete, below it gravel */
const HAMLET = 12;

const toStops = (stops, x, z) => Math.min(...stops.map(s => Math.hypot(s.x - x, s.z - z)));

/** Whether the way in from the street at px, pz is open for a bus */
function open(px, pz, nx, nz, from, to) {
  for (let t = from; t <= to; t += 1) {
    for (const e of [-2, 0, 2]) {
      const [x, z] = [px + nx * t - nz * e, pz + nz * t + nx * e];
      if (isWet(x, z) || nearRail([[x, z]], 5)) return false;
      for (const b of buildings(x, z, 20)) if (inPoly(x, z, b.P)) return false;
    }
  }
  return true;
}

/** Whether a rectangle reaches into water on the map the game paints water from, which is coarser than the one survey() reads */
function wet(x, z, yaw, w, d) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  for (let u = -w / 2; u <= w / 2; u += 2) for (let v = -d / 2; v <= d / 2; v += 2) if (isWet(x + c * u + s * v, z - s * u + c * v)) return true;
  return false;
}

/** { x, z, yaw, w, d, way: metres from the front to the edge of the street, paved } or null */
export function plot(kind, stops, taken) {
  const cx = stops.reduce((s, p) => s + p.x, 0) / stops.length;
  const cz = stops.reduce((s, p) => s + p.z, 0) / stops.length;
  const houses = builtUp(cx, cz, 80);
  if (kind === 'terminus' && houses > CROWD) return null;
  const reach = REACH[kind];
  const wide = reach + Math.max(...stops.map(s => Math.hypot(s.x - cx, s.z - cz)));
  const land = survey(cx, cz, wide + 60, { taken });
  let best = null;
  for (const k of kerbs(cx, cz, wide + 20, 4)) {
    for (const back of BACK) {
      const way = pavement(k.c) + EDGE + back;
      SIZES[kind].forEach(([w, d], i) => {
        const off = k.half + way + d / 2;
        const [x, z] = [k.px + k.nx * off, k.pz + k.nz * off];
        const far = toStops(stops, x, z);
        const cost = far + i * STEP[kind] + back;
        if (far > reach || best && cost >= best.cost - 1e-6) return;
        const yaw = Math.atan2(-k.nx, -k.nz);
        const hard = yard(land, x, z, yaw, w, d);
        if (hard < HARD[kind] || !open(k.px, k.pz, k.nx, k.nz, k.half + 1, k.half + way) || wet(x, z, yaw, w, d)) return;
        best = { x, z, yaw, w, d, way, cost, paved: hard > .85 && houses >= HAMLET };
      });
    }
  }
  return best;
}
