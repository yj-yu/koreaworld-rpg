// Who goes round a running track: walkers on the outer lanes, runners on the inner ones, all of them against the clock (World Athletics, technical rule 17:
//   the inside of the track to the left hand). Korean city tracks ask the walkers to keep to the outer lanes. ESTIMATED: speeds of 4.5 to 6 km/h for walkers and 8 to 12 for runners.
import { hash } from '../../../../../nature/kit.js';
import { LANE } from '../../../../../grounds/pitches/sizes.js';

const { floor, max, min } = Math;

/** track: { straight, radius, lanes }. Answers [{ role, r: metres from the middle of the bends, speed, stride, from: 0 to 1 }], two in one lane never near each other */
export function laps({ straight, radius, lanes, seed, walkers, runners, cold }) {
  const lane = i => radius + (i + .5) * LANE;
  const out = [];
  // walkers in twos and alone, on the outer half
  const outer = max(1, floor(lanes / 2));
  for (let i = 0, group = 0; i < walkers; group++) {
    const two = i + 1 < walkers && outer > 1 && hash(seed, group, 81) < .5;
    const speed = 1.25 + .4 * hash(seed, group, 82);
    const from = (group + .5 * hash(seed, group, 83)) / max(1, walkers);
    const at = floor(hash(seed, group, 84) * (outer - +two));
    for (let k = 0; k < 1 + two; k++, i++) {
      const old = hash(seed, i, 85);
      out.push({ role: old < .34 ? 'walkerOld' : old < .7 ? 'walkerWoman' : 'walker', r: lane(lanes - 1 - at - k), speed, stride: 1.25, from: from + k * .15 / (2 * straight + 7 * radius) });
    }
  }
  const inner = max(1, lanes - outer);
  for (let i = 0; i < runners; i++) {
    const role = cold ? 'joggerLayered' : hash(seed, i, 86) < .4 ? 'joggerWoman' : 'jogger';
    out.push({ role, r: lane(i % min(inner, 4)), speed: 2.3 + 1.1 * hash(seed, i, 87), stride: 1.75 + .25 * hash(seed, i, 88), from: (i + .6 * hash(seed, i, 89)) / max(1, runners) });
  }
  return out;
}

/** Along a straight strip for sprints: there at a run and back again */
export const strip = ({ long, lanes, seed, runners, kids }) => Array.from({ length: min(runners, lanes) }, (_, i) => ({
  role: kids ? 'redKid' : 'jogger', u: 0, v: (i - (lanes - 1) / 2) * LANE, yaw: Math.PI / 2, way: long / 2 - 3, speed: 2.6 + hash(seed, i, 90), stride: 1.8,
}));
