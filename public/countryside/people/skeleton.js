// The arms in numbers, on the side of the script: where a hand is in a pose, and the pose that brings it to a place. A task says where the hands go, not how
// the elbows get there. The same turns as in motion.js (compared by the test).
import { ANKLE, BACK, ELBOW, HAND, HIP, KNEE, SHOULDER, SHOULDER_X } from './body.js';

const { cos, hypot, max, min, sin } = Math;

const deep = (p, thigh, knee) => (HIP - KNEE) * cos(thigh) + (KNEE - ANKLE) * (cos(knee) * cos(p.pFold) * cos(thigh) + sin(knee) * sin(thigh)) + ANKLE;

/** Height of the hip joints over the ground */
export const rootOf = p => p.pRoot || max(deep(p, p.pThighL, p.pKneeL), deep(p, p.pThighR, p.pKneeR));

// A search moves only the arm. Keep the torso turns and leg height
// fixed across its trials, in the same order as the vertex shader.
function palmFor(p, side) {
  const root = rootOf(p);
  const ch = cos(p.pHunch), sh = sin(p.pHunch);
  const cb = cos(p.pBend), sb = sin(p.pBend);
  const ct = cos(p.pTwist), st = sin(p.pTwist);
  return (raise, out, elbow, point) => {
    const drop = ELBOW + (HAND - ELBOW) * cos(-elbow) - SHOULDER;
    const x = side * SHOULDER_X - drop * sin(side * out);
    const y = SHOULDER + drop * cos(out) - SHOULDER;
    const z = (HAND - ELBOW) * sin(-elbow);
    const cr = cos(-raise), sr = sin(-raise);
    const upperY = SHOULDER + y * cr - z * sr;
    const upperZ = y * sr + z * cr;
    const backY = BACK + (upperY - BACK) * ch - upperZ * sh;
    const backZ = (upperY - BACK) * sh + upperZ * ch;
    const hipY = HIP + (backY - HIP) * cb - backZ * sb;
    const hipZ = (backY - HIP) * sb + backZ * cb;
    point[0] = x * ct + hipZ * st;
    point[1] = hipY + root - HIP;
    point[2] = hipZ * ct - x * st;
    return point;
  };
}

/** Place of the palm. side: 1 left, -1 right; arm: [raise, out, elbow] */
export function handAt(p, side, [raise, out, elbow]) {
  return palmFor(p, side)(raise, out, elbow, []);
}

const LIMITS = [[-.9, 3.1], [-.5, 1.5], [.05, 2.5]];
const NEAR = .004; // metres: this is good enough
const CLOSE = .015; // and this for an act of sport, sought from the pose before it
const START = [[.5, .15, .5], [1.4, .3, 1.2], [2.3, .2, .6], [.2, .5, 1.8]];

/** Finds { arm: [raise, out, elbow], off } that brings the palm as near to a place as the arm reaches. A step for every start of the search. from: a start to be tried first */
export function* reachFor(p, side, goal, from = null) {
  const palm = palmFor(p, side), point = [0, 0, 0];
  const miss = arm => {
    palm(arm[0], arm[1], arm[2], point);
    return hypot(point[0] - goal[0], point[1] - goal[1], point[2] - goal[2]);
  };
  let best = null;
  for (const start of from ? [from, ...START] : START) {
    const arm = [...start];
    let off = miss(arm);
    // a compass search: a step along every joint, halved when none helps
    for (let step = .4; step > .002 && off > NEAR;) {
      // Try all six neighbours from the same centre. Restore each
      // coordinate before testing the next, then apply the winning move.
      let joint = -1, value;
      for (let k = 0; k < 3; k++) {
        const center = arm[k];
        for (let sign = -1; sign <= 1; sign += 2) {
          arm[k] = max(LIMITS[k][0], min(LIMITS[k][1], center + sign * step));
          const m = miss(arm);
          if (m < off - 1e-6) {
            joint = k;
            value = arm[k];
            off = m;
          }
        }
        arm[k] = center;
      }
      if (joint >= 0) arm[joint] = value;
      else step /= 2;
    }
    if (!best || off < best.off) best = { arm, off };
    yield;
    if (off <= (from ? CLOSE : NEAR)) break;
  }
  return best;
}
