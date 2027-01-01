// Lessons at a driving school: the yellow cars go their round over the course, stop at red, on the hill and in the bay, and wait at the start for the next one.
//   READ from 도로교통법 시행규칙 별표 23: what is driven (hill, straight over 20 km/h, right-angled parking, junctions with signals). ESTIMATED: the order, speeds, how many are out.
// While there are lessons the cars that stand on the road of the course are away: they are the ones that drive. Cars parked in the yard stay.
import { car } from '../../training/beside.js';
import { HILL } from '../../training/format.js';
import { rise } from '../../training/course.js';
import { store } from '../../training/real.js';
import { LIFT } from '../../drape.js';
import { drive, mapped, placesAt, stepsOf } from '../clock.js';
import { onWheels } from '../ground.js';
import { teaching } from '../hours.js';
import { phaseAt, placeAt, planOf } from '../plan.js';
import { AXLE, STEP, courseOf, paceOf, routeOf } from './route.js';
import { PROGRAMME, untilGreen } from './signals.js';

const { abs, cos, hypot, max, min, sin } = Math;
const ROUND = 160;     // metres round a hill in which its course lies
const MOST = 3;        // cars on a course
const APART = 5.4;     // metres from middle to middle that two cars keep at least
const LEAST = 4;       // seconds of green that a car needs to come over a junction

/** Seconds of a round: { times, all (a whole number of programmes of the signals) }. Where a signal is red as the car comes, it stands until it is green */
export function* timetable(course, P) {
  const limit = paceOf(course, P);
  const waits = new Map(P.flatMap((q, i) => (typeof q.halt === 'number' ? [[i, q.halt]] : [])));
  const run = () => drive({ step: STEP, limit, gain: 1.1, brake: 1.4, wait: i => waits.get(i) || 0 });
  let way = run();
  for (const [i, q] of P.entries()) {
    if (typeof q.halt !== 'object' || !untilGreen(q.halt.road, way.times[i].t, LEAST)) continue;
    limit[i] = 0;
    way = run(); // it comes a little later now, as it slows down
    waits.set(i, untilGreen(q.halt.road, way.times[i].t, LEAST));
    way = run();
    yield;
  }
  return { ...way, all: Math.ceil(way.all / PROGRAMME) * PROGRAMME };
}

const middleOf = q => [q.u + sin(q.yaw) * AXLE, q.v + cos(q.yaw) * AXLE];

/**
 * As many cars as can be out without coming too near one another: [{ track, shift (share of the round) }]. ways: the points of the way of each track.
 * They start whole programmes of the signals apart, so that each finds them as the timetable says
 */
export function* carsFor(ways, plan, most = MOST) {
  const steps = Math.round(plan.cycle / 1.5);
  const rounds = Math.round(plan.cycle / PROGRAMME);
  const at = plan.tracks.map((track, k) => Array.from({ length: steps }, (_, i) => {
    const u = placeAt(track, 0, phaseAt(plan, { shift: 0 }, plan.cycle * i / steps));
    return middleOf(ways[k][min(ways[k].length - 1, Math.floor(u))]);
  }));
  yield;
  const place = ({ track, k }, i) => at[track][(i + Math.round(k * steps / rounds)) % steps];
  const clear = (a, b) => {
    for (let i = 0; i < steps; i++) {
      const [p, q] = [place(a, i), place(b, i)];
      if (hypot(p[0] - q[0], p[1] - q[1]) < APART) return false;
    }
    return true;
  };
  const out = [{ track: 0, k: 0 }];
  for (let j = 1; j < rounds * ways.length && out.length < most; j++) {
    const car = { track: (j + 1) % ways.length, k: Math.floor(j / ways.length) };
    if (out.every(o => clear(o, car))) out.push(car);
    yield;
  }
  return out.map(({ track, k }) => ({ track, shift: k / rounds }));
}

const NOBODY = { solid() {} };
function yellow(far, near) {
  for (const _ of car({ far, near, look: 0, ...NOBODY }));
}

/** The plan of a course. H: height of the ground. The first car goes the whole way with the bay, others may only go round, several times while the first goes once */
export function* lesson(course, H, count) {
  const [s, c] = [sin(course.yaw), cos(course.yaw)];
  const height = (u, v) => {
    const t = u - course.hill;
    const up = abs(v - course.q) < 4 && abs(t) < HILL.long / 2 + 1 ? rise(t) : 0;
    return H(course.x + c * u + s * v, course.z - s * u + c * v) + LIFT + up;
  };
  const ways = [routeOf(course, Math.round(abs(course.x)) % 4), routeOf({ ...course, bays: [] })];
  yield;
  const [whole, round] = [yield* timetable(course, ways[0]), yield* timetable(course, ways[1])];
  const cycle = whole.all;
  const often = cycle / round.all;
  const tracks = [];
  for (const [k, table] of (Number.isInteger(often) && often > 1 ? [whole, round] : [whole]).entries()) {
    const path = yield* mapped(ways[k], 40, q => onWheels(height, ...middleOf(q), q.yaw, 1.5, 2 * AXLE));
    const clock = placesAt(table, table.all, stepsOf(table.all, .5));
    // the end of a round is where the next one begins
    const n = path.length - 1;
    tracks.push(k ? { path: path.slice(0, n), loop: true, clock: Array.from({ length: often }, (_, i) => (i ? clock.slice(1) : clock).map(u => u + i * n)).flat() } : { path, clock });
  }
  const plan = planOf({ x: course.x, y: 0, z: course.z, yaw: course.yaw, cycle, reach: hypot(course.p, course.q) + 14, tracks, parts: [{ draw: yellow }] });
  const [first] = plan.parts;
  plan.parts = (yield* carsFor(ways.slice(0, tracks.length), plan, max(2, min(MOST, count + 1)))).map(car => ({ ...first, ...car }));
  return plan;
}

const known = new WeakMap(); // hill -> machine

export function lessonsNear(sites, env) {
  const out = [];
  for (const s of sites) {
    if (s.kind !== 'hill') continue;
    if (!known.has(s)) {
      const course = courseOf(s, store.near(s.x, s.z, ROUND));
      known.set(s, course && machine(s, course, env));
    }
    if (known.get(s)) out.push(known.get(s));
  }
  return out;
}

function machine(hill, course, env) {
  const { cars, pieces } = course;
  const roads = pieces.filter(p => p.kind === 'road' || p.kind === 'bend').map(p => `training:${p.k}`);
  return {
    key: `lesson ${hill.k}`, x: course.x, z: course.z, r: hypot(course.p, course.q), reach: 150, fine: 40, hush: true, idle: 'drive', sites: cars,
    cost: { corners: 2000, parts: 3, texels: 3400 },
    seen: drawn => roads.some(k => drawn.has(k)) && !cars.some(s => drawn.has(`training:${s.k}`)),
    mode: clock => (teaching(clock) ? 'drive' : null),
    plan: () => lesson(course, env.H, cars.length),
  };
}
