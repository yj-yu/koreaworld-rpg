// Golfers on the courses and driving ranges of public/grounds/golf: a group of four with a caddie and a cart at a tee, a group on a green, players in the bays.
//   MEASURED: tees, greens and ranges (OpenStreetMap through Overture, ODbL). ESTIMATED: at which of them a group is just now (calendar.js, onCourse).
import { hash } from '../../../../nature/kit.js';
import { frame } from '../../../hill/frame.js';
import { TEE } from '../../../../grounds/golf/course.js';
import { BAYS_DEEP } from '../../../../grounds/golf/format.js';
import { BAY } from '../../../../grounds/golf/range.js';
import { store } from '../../../../grounds/golf/real.js';
import { LIFT } from '../../../../grounds/drape.js';
import { player } from '../../sport/cast.js';
import { drawsOf } from '../../ground.js';
import { onCourse, onRange } from './calendar.js';
import { practising, putting, teeing } from './games/golf.js';
import { BEATS } from './script.js';
import { beside, perform } from './stage.js';

const { cos, floor, max, min, round, sin } = Math;
const MIDDLE = 1;     // of the three tees of a hole the one most play from
const SPELL = 4;      // times an hour that groups come and go
const FLOORS = [.13, 3.38]; // metres of the mats over the foot of the hall, as range.js builds them
const UNEVEN = .5;    // metres the ground under a cart may rise
const KEPT = 200;

const within = (P, u, v) => {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [[a, b], [p, q]] = [P[i], P[j]];
    if (b > v !== q > v && u < (p - a) * (v - b) / (q - b) + a) inside = !inside;
  }
  return inside;
};

/** From a point inside an outline to its edge in a direction */
function edgeFrom(P, [u, v]) {
  return t => {
    let d = 1;
    while (d < 40 && within(P, u + sin(t) * d, v + cos(t) * d)) d += .5;
    return d;
  };
}

function spotOf(site, env, lift) {
  const f = frame(site, env);
  return {
    x: site.x, z: site.z, yaw: 0, at: f.world, back: (x, z) => [x - site.x, z - site.z],
    y: (u, v) => f.ground(u, v) + (within(site.P, u, v) ? lift : 0),
  };
}

/** The cart stands on fairly level ground beside the tee, on either side */
function* parked([back, aside], dir, spot, env, put) {
  for (const s of [1, -1]) {
    const [u, v] = [sin(dir) * back + cos(dir) * aside * s, cos(dir) * back - sin(dir) * aside * s];
    const [x, z] = spot.at(u, v);
    const all = [[-1.6, 0], [1.6, 0], [0, .7], [0, -.7]].map(([a, b]) => spot.y(u + sin(dir) * a + cos(dir) * b, v + cos(dir) * a - sin(dir) * b));
    if (!env.free(x, z, 1.9) || max(...all) - min(...all) > UNEVEN) continue;
    yield* beside([{ thing: 'cart', u, v, yaw: dir }], spot, env, 0, put);
    return;
  }
}

/** Scene and spot of a group at a tee or on a green */
export function groupAt(site, seed, env) {
  if (site.kind === 'tee') return { scene: teeing({ dir: site.dir, seed }), spot: spotOf(site, env, TEE) };
  return { scene: putting({ pin: site.pin, far: edgeFrom(site.P, site.pin), seed }), spot: spotOf(site, env, LIFT) };
}

const spellOf = ({ hour }) => floor(hour * SPELL);
function group(site) {
  const { seed } = drawsOf(site.x, site.z, 0);
  return {
    key: `golf:${site.k}`, x: site.x, z: site.z, r: site.r + 3,
    state: (clock, sun) => hash(seed, clock.day, spellOf(clock)) < onCourse(clock, sun),
    * place(put, env, clock) {
      const own = seed + clock.day * 7 + spellOf(clock);
      const { scene, spot } = groupAt(site, own, env);
      yield* perform(scene, spot, env, own, put);
      if (scene.cart) yield* parked(scene.cart, site.dir, spot, env, put);
    },
  };
}

/** The bays that are taken: [{ u, floor }] */
export function baysTaken(long, share, seed, day) {
  const n = round(long / BAY);
  const out = [];
  for (const level of FLOORS.keys()) for (let i = 0; i < n; i++) if (hash(seed, i + level * 50, day) < share) out.push({ u: ((i + .5) / n - .5) * (long - .3), level });
  return out;
}

function range(site, spell) {
  const { seed } = drawsOf(site.x, site.z, 0);
  return {
    // most who come after work are others than those of the day
    key: `range:${site.k}:${spell}`, x: site.x, z: site.z, r: site.r,
    state: clock => (clock.hour >= 17) === !!spell && onRange(clock) > 0,
    * place(put, env, clock) {
      const f = frame(site, env);
      // as range.js sets the hall: on its highest corner
      const top = max(...[-1, 0, 1].flatMap(a => [-1, 1].map(b => f.ground(a * site.long / 2, b * BAYS_DEEP / 2))));
      yield;
      for (const [i, { u, level }] of baysTaken(site.long, onRange(clock), seed + spell, clock.day).entries()) {
        const p = practising(u, seed + i);
        const places = Array.from({ length: BEATS }, (_, k) => {
          const [x, z] = f.world(...p.at[k]);
          return [x, top + FLOORS[level], z, p.yaw[k] + site.yaw, p.act[k]];
        });
        put(player(p.role, places, seed + i, { beat: 4.2, delay: 4 * hash(seed, i, 96), cycle: p.cycle }));
        yield;
      }
    },
  };
}

export function onCourses(env) {
  const known = new Map(); // key of a site -> its plans
  return (x, z, r) => {
    const out = [];
    for (const site of store.near(x, z, r)) {
      let plans = known.get(site.k);
      if (!plans) {
        plans = site.kind === 'bays' ? [range(site, 0), range(site, 1)]
          : site.kind === 'green' || site.kind === 'tee' && site.half && site.colour === MIDDLE ? [group(site)] : [];
        known.set(site.k, plans);
      }
      for (const plan of plans) out.push(plan);
    }
    while (known.size > KEPT) known.delete(known.keys().next().value);
    return out;
  };
}
