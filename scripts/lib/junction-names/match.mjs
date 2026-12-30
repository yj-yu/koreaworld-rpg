// Which names the game can use. Plates hang under signals, so a name is kept when a light of the game can stand within REACH of it:
//   surveyed:  a junction of the signal survey (public/data/regional-signals/), or
//   estimated: an arterial (class 0 to 2) of the regional road packs meets a road of class 0 to 3 at an angle. This is where the traffic
//              puts an estimated light (public/traffic-ext/regional.js createQueues, usual).
// The name keeps its mapped position. The game looks it up from the light with the same distance.
import { REACH } from '../../../public/traffic-ext/junction-names/index.js';

const ANGLE = .72;  // cosine: more parallel than this and one road goes on as the other
const TOUCH = 1.5;  // ends that meet are this close (m): the packs store decimetres and split roads at their slots

// The point where two segments [ax, az, bx, bz, ...] cross or touch, or null
export function meet(p, q) {
  const px = p[2] - p[0], pz = p[3] - p[1], qx = q[2] - q[0], qz = q[3] - q[1], lp = Math.hypot(px, pz), lq = Math.hypot(qx, qz), cross = px * qz - pz * qx;
  if (Math.abs(px * qx + pz * qz) >= ANGLE * lp * lq) return null;
  const dx = q[0] - p[0], dz = q[1] - p[1], t = (dx * qz - dz * qx) / cross, u = (dx * pz - dz * px) / cross;
  return t < -TOUCH / lp || t > 1 + TOUCH / lp || u < -TOUCH / lq || u > 1 + TOUCH / lq ? null : [p[0] + px * t, p[1] + pz * t];
}

// segments: near() of scripts/lib/road-signs/game-roads.mjs around (x, z). [ax, az, bx, bz, half width, class, flags]
export function crossingNear(segments, x, z, reach = REACH) {
  const roads = [...segments].filter(s => s[5] <= 3), main = roads.filter(s => s[5] <= 2);
  for (const p of main) for (const q of roads) {
    if (p === q) continue;
    const at = meet(p, q);
    if (at && Math.hypot(at[0] - x, at[1] - z) <= reach) return true;
  }
  return false;
}

// surveyedNear(x, z, reach): does the survey have a junction there. near(x, z, r): road segments. Adds r.by to the rows it keeps.
export function matchNames(rows, surveyedNear, near) {
  const kept = [];
  for (const r of rows) {
    const by = surveyedNear(r.x, r.z, REACH) ? 'surveyed' : crossingNear(near(r.x, r.z, REACH), r.x, r.z) ? 'estimated' : null;
    if (by) kept.push({ ...r, by });
  }
  return kept;
}
