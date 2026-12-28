// The arms in numbers, on the side of the script: where a hand is in a pose, and the pose that brings it to a place. A task says where the hands go, not how
// the elbows get there. The same turns as in motion.js (compared by the test).
import { ANKLE, BACK, ELBOW, HAND, HIP, KNEE, SHOULDER, SHOULDER_X } from './body.js';

const { cos, hypot, max, min, sin } = Math;

const nod = ([x, y, z], jy, a) => [x, jy + (y - jy) * cos(a) - z * sin(a), (y - jy) * sin(a) + z * cos(a)];
const yaw = ([x, y, z], a) => [x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a)];

const deep = (p, thigh, knee) => (HIP - KNEE) * cos(thigh) + (KNEE - ANKLE) * (cos(knee) * cos(p.pFold) * cos(thigh) + sin(knee) * sin(thigh)) + ANKLE;

/** Height of the hip joints over the ground */
export const rootOf = p => p.pRoot || max(deep(p, p.pThighL, p.pKneeL), deep(p, p.pThighR, p.pKneeR));

/** Place of the palm. side: 1 left, -1 right; arm: [raise, out, elbow] */
export function handAt(p, side, [raise, out, elbow]) {
  let q = nod([0, HAND, 0], ELBOW, -elbow);
  const y = q[1] - SHOULDER;
  q = [side * SHOULDER_X - y * sin(side * out), SHOULDER + y * cos(out), q[2]];
  q = nod(nod(nod(q, SHOULDER, -raise), BACK, p.pHunch), HIP, p.pBend);
  q = yaw(q, p.pTwist);
  return [q[0], q[1] + rootOf(p) - HIP, q[2]];
}

const LIMITS = [[-.9, 3.1], [-.5, 1.5], [.05, 2.5]];
const NEAR = .004; // metres: this is good enough
const CLOSE = .015; // and this for an act of sport, sought from the pose before it
const START = [[.5, .15, .5], [1.4, .3, 1.2], [2.3, .2, .6], [.2, .5, 1.8]];

/** Finds { arm: [raise, out, elbow], off } that brings the palm as near to a place as the arm reaches. A step for every start of the search. from: a start to be tried first */
export function* reachFor(p, side, goal, from = null) {
  const miss = arm => hypot(...handAt(p, side, arm).map((v, i) => v - goal[i]));
  let best = null;
  for (const start of from ? [from, ...START] : START) {
    let arm = start;
    let off = miss(arm);
    // a compass search: a step along every joint, halved when none helps
    for (let step = .4; step > .002 && off > NEAR;) {
      let better = null;
      for (let k = 0; k < 3; k++) {
        for (const s of [-step, step]) {
          const next = arm.map((v, i) => (i === k ? max(LIMITS[k][0], min(LIMITS[k][1], v + s)) : v));
          const m = miss(next);
          if (m < off - 1e-6) [better, off] = [next, m];
        }
      }
      if (better) arm = better;
      else step /= 2;
    }
    if (!best || off < best.off) best = { arm, off };
    yield;
    if (off <= (from ? CLOSE : NEAR)) break;
  }
  return best;
}
