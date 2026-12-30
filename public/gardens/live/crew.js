// Gardeners at work in the theme gardens, as a source of crews for public/countryside/people: raking leaves in autumn and winter, planting in spring, weeding in
// summer, sweeping the way before the gate opens. At most three beds of a garden have somebody at them.
// ESTIMATED: how many work where. Hours: from half an hour before opening, as the countryside works (heat, lunch and rain: ../../countryside/people/calendar.js).
import { hash } from '../../nature/kit.js';
import { momentOf } from '../../retreats/calendar.js';
import { hot, on, within, working } from '../../countryside/people/calendar.js';
import { person } from '../../countryside/people/tasks.js';
import { shut } from '../calendar.js';
import { BED, createPlaces } from '../places.js';
import { pointOf } from '../zoo/plan.js';

const MOST = 3;
const SEEN_BED = 1.9; // metres in front of the bed, off its edge and its plates

/** What gardeners do on a day of the year: roles of tasks.js, null when nothing is to be done */
export function workOf(day) {
  if (within(day, on(3, 10), on(4, 25))) return ['planter', 'raker'];
  if (within(day, on(4, 26), on(10, 10))) return ['weeder', 'picker'];
  return ['raker', 'sweeper'];
}

/** The beds that have a gardener on a day: others every day */
export function bedsOf(place, day) {
  return place.pieces.filter(p => p.role === 'bed').map(p => ({ p, draw: hash(p.seed % 9973, day, 98) })).sort((a, b) => a.draw - b.draw).slice(0, MOST).filter(b => b.draw < .75).map(b => b.p);
}

function crew(piece, env) {
  const seed = piece.seed % 9973;
  return {
    key: `gardener:${piece.x},${piece.z}`, x: piece.x, z: piece.z, r: piece.r,
    state: (clock, sun) => globalThis.__koopGardens !== false && working(clock, sun, hash(seed, 1, 99)) && !(shut(piece.place, momentOf(env.dayMs, { hour: clock.hour })) && hot(clock.day)),
    * place(put, _, clock) {
      const roles = workOf(clock.day);
      const role = roles[seed % roles.length];
      const u = (hash(seed, clock.day, 100) - .5) * BED[0];
      const [x, z] = pointOf(piece)(u, BED[1] + SEEN_BED);
      if (!env.free(x, z, .4)) return;
      put(person(role, { x, y: env.H(x, z), z }, piece.yaw + Math.PI, seed)); // face to the bed
    },
  };
}

export function inGardens(env) {
  let places = null;
  env.json('country/gardens.json').then(d => { places = createPlaces({ places: d.places.filter(p => p.kind === 'garden') }); }, () => {});
  return (x, z, r, clock) => (places ? places.near(x, z, r).flatMap(p => bedsOf(p, clock.day)).filter(p => Math.hypot(p.x - x, p.z - z) < r + p.r).map(p => crew(p, env)) : []);
}
