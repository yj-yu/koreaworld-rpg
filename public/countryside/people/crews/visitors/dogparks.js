// Owners in the dog parks of public/grounds/training: two or three in talk with the leash taken up, others on a bench. Their dogs are those of ../../../animals/dogparks.js.
// ESTIMATED: that most parks have somebody on a good evening, two to four of them.
import { meetingAt } from '../../../../grounds/training/meeting.js';
import { store } from '../../../../grounds/training/real.js';
import { frame } from '../../../field/ground.js';
import { wearOn } from '../../visitors/dress.js';
import { dogTime, sitting } from '../../visitors/hours.js';
import { once, planAt, standing } from './place.js';
import { BENCHES } from './play-places.js';
import { onBench } from './seats.js';

const { cos, floor, PI, sin } = Math;
export const MET = .8; // share of the parks on the best hours
const RING = .75; // metres from the middle of the group to each

/** How many owners stand together on a day */
export const ownersOn = daily => 2 + floor(daily(2) * 2.2);

function* owners(lock, put, env, { day }, { seed, daily }) {
  const place = meetingAt(lock);
  yield;
  if (!place) return;
  const n = ownersOn(daily);
  const turn = daily(3) * 2 * PI;
  for (let k = 0; k < n; k++) {
    const a = turn + k / n * 2 * PI;
    const role = k ? ['woman', 'owner', 'owner'][floor(daily(4 + k) * 3)] : 'owner';
    const p = standing(env, role, [place.x + RING * sin(a), place.z + RING * cos(a)], a + PI, seed + k, { wear: wearOn(role === 'woman' ? 'woman' : 'man', day) });
    if (p) put(p);
    yield;
  }
}

function* seatedThere(bench, put, env, { day }, { seed, daily }) {
  const { wide, top } = BENCHES.seat;
  for (const a of onBench(frame(bench.x, bench.z, bench.yaw), { wide, top: env.H(bench.x, bench.z) + top, turn: daily(2) < .5 ? PI : 0, most: 2 }, day, seed, daily(3))) put(a);
}

const plansOf = once(thing => {
  if (thing.kind === 'lock') return [planAt(thing, 'dogpark', 25, (clock, sun) => MET * dogTime(clock, sun), (...a) => owners(thing, ...a))];
  if (thing.kind !== 'bench') return [];
  return [planAt(thing, 'bench', 2, (clock, sun) => .3 * Math.min(dogTime(clock, sun), sitting(clock, sun)), (...a) => seatedThere(thing, ...a))];
});

export const inDogParks = (x, z, r) => store.near(x, z, r).flatMap(plansOf);
