// The games on the pitches and tracks of public/grounds/pitches: which game a court has, as plans for the crews round the player.
//   MEASURED: the pitches, their courts and floodlights (OpenStreetMap through Overture, ODbL). ESTIMATED: that anybody plays there now (calendar.js).
//   Left out: the great stadiums, which have their own matches (public/grounds/site.js) and no pitch in these tiles; bare grounds of an unknown sport, and
//   hockey and handball, seventeen pitches, whose sticks and throws nobody here has learnt.
import { hash } from '../../../../nature/kit.js';
import { frame } from '../../../hill/frame.js';
import { baseOf, moundOf } from '../../../../grounds/pitches/sizes.js';
import { courtOf } from '../../../../grounds/pitches/colours.js';
import { homeOf } from '../../../../grounds/pitches/diamond.js';
import { BASKET, isHalf } from '../../../../grounds/pitches/marks/courts.js';
import { courtsOf } from '../../../../grounds/pitches/parts.js';
import { store } from '../../../../grounds/pitches/real.js';
import { COURT, liftOf } from '../../../../grounds/pitches/surface.js';
import { runner, roundTrack } from '../../sport/cast.js';
import { person } from '../../tasks.js';
import { drawsOf } from '../../ground.js';
import { PLAYED, TRACK_HOURS, bright, gamesOf, lessonsOf, onTrack, open } from './calendar.js';
import { baseball } from './games/baseball.js';
import { hoops } from './games/hoops.js';
import { laps, strip } from './games/laps.js';
import { dodgeball, warmUp } from './games/lesson.js';
import { archery, gateball, skate } from './games/quiet.js';
import { badminton, jokgu, tennis, volleyball } from './games/rally.js';
import { aside } from './games/side.js';
import { sideFor, soccer } from './games/soccer.js';
import { UNKNOWN, givesWay, sizeOf, thingsOn } from './places.js';
import { perform } from './stage.js';

const { PI, floor, hypot, max, min, round } = Math;
const KEPT = 60;    // pitches whose plans are remembered
const PATIENCE = 6; // looks to wait for the villages that tell how large a place is
const STREETS = .7; // size of a place whose tracks have some light from the streets in the evening

const cold = day => day < 75 || day > 318;
const sides = (day, kids) => (kids ? ['redKid', 'blueKid'] : cold(day) ? ['redLayered', 'blueLayered'] : ['redPlayer', 'bluePlayer']);

/** A court as the ground of a scene. lift: metres of its paint over the ground of the game, turned: it lies across the pitch */
function spotOf(p, env, { u = 0, v = 0, turned = false } = {}, lift = liftOf(p)) {
  const f = frame(p, env);
  const at = turned ? (a, b) => f.world(u - b, v + a) : (a, b) => f.world(u + a, v + b);
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  return {
    x: p.x, z: p.z, yaw: p.yaw, turn: turned ? -PI / 2 : 0, at,
    y(a, b) {
      const [x, z] = at(a, b);
      return env.H(x, z) + lift;
    },
    back(x, z) {
      const [a, b] = [c * (x - p.x) - s * (z - p.z) - u, s * (x - p.x) + c * (z - p.z) - v];
      return turned ? [b, -a] : [a, b];
    },
  };
}

const FIELD_BALL = { futsal: 'futsalBall' };
/** Free ground round a court: [metres from the net to the end, to the side] */
function room(p, c) {
  const [endStep, sideStep] = [p.cols > 1 && !p.turned || p.rows > 1 && p.turned, p.rows > 1 && !p.turned || p.cols > 1 && p.turned];
  const [along, across] = p.turned ? [p.wide, p.long] : [p.long, p.wide];
  return {
    end: min(endStep ? p.stepLong / 2 : Infinity, along / 2 - Math.abs(p.turned ? c.v : c.u) - .5),
    side: min(sideStep ? p.stepWide / 2 : Infinity, across / 2 - Math.abs(p.turned ? c.u : c.v) - .5),
  };
}

const COURT_GAMES = {
  tennis: (c, seed, day, space) => tennis({ ...c, seed, ...space }),
  badminton: (c, seed, day, space) => badminton({ ...c, seed, ...space }),
  jokgu: (c, seed, day, space) => jokgu({ ...c, seed, roles: sides(day), ...space }),
  volleyball: (c, seed, day, space) => volleyball({ ...c, seed, roles: sides(day), ...space }),
  beach: (c, seed, day, space) => volleyball({ ...c, seed, roles: sides(day), beach: true, ...space }),
  gateball: (c, seed, day, { side }) => gateball({ ...c, seed, side }),
};

/** The scene of a game on one court: { scene, spot } */
export function stageOf(p, parts, court, who, seed, day, env, pupils = 16) {
  if (court?.hoop) {
    const { c, way } = court.hoop;
    const k = max(.6, c.wide / 15);
    const half = isHalf(c.kind, c.long, c.wide);
    const ring = [way * (c.long / 2 - BASKET * k), 0];
    const reach = half ? c.long - BASKET * k - .3 : c.long / 2 - BASKET * k - .3;
    return { scene: hoops({ ring, way, reach, wide: c.wide, seed, roles: sides(day), alone: hash(seed, 12) < .35 || c.wide < 9 }), spot: spotOf(p, env, c, liftOf(p, courtOf(p.surface, p.variant) ? COURT : 0)) };
  }
  if (court) return { scene: COURT_GAMES[p.kind](court, seed, day, room(p, court)), spot: spotOf(p, env, court, liftOf(p, courtOf(p.surface, p.variant) ? COURT : 0)) };
  const spot = spotOf(p, env);
  if (who === 'warmUp') return { scene: warmUp({ pupils, seed }), spot };
  if (who === 'dodgeball') return { scene: dodgeball({ pupils, seed }), spot };
  if (p.kind === 'baseball') {
    const base = baseOf(p.radius);
    return { scene: baseball({ home: homeOf(p)[1], base, mound: moundOf(base) }), spot };
  }
  if (p.kind === 'archery') return { scene: archery({ line: p.long / 2 - 3, wide: p.wide, seed }), spot };
  if (p.kind === 'skate') return { scene: skate({ long: p.long, wide: p.wide, seed, ramps: parts.filter(t => t.part === 'ramp') }), spot };
  const kids = who !== 'club';
  const [long, wide] = [p.lineLong, p.lineWide];
  const many = sideFor(long);
  const scene = soccer({
    long, wide, seed, name: FIELD_BALL[p.kind], roles: { sides: sides(day, kids), keeper: kids ? null : 'keeper' }, referee: who === 'soccer' ? 'teacher' : many > 5 ? 'referee' : null,
  });
  const some = who === 'soccer' ? 0 : floor((many > 5 ? 3 : 1) + 4 * hash(seed, 13));
  scene.still = aside({ lines: [long, wide], edge: [p.long, p.wide], solids: thingsOn(p, parts), who: kids ? ['fan', 'fanWoman'] : sides(day), count: some, seed });
  return { scene, spot };
}

/** The places of a pitch at which a game can go on: whole fields (null), courts, or baskets */
function courtsIn(p) {
  if (p.kind === 'basketball') return courtsOf(p).flatMap(c => (isHalf(c.kind, c.long, c.wide) ? [1] : [1, -1]).map(way => ({ u: c.u, v: c.v, hoop: { c, way } })));
  return p.cols ? courtsOf(p) : [null];
}

/** A plan of a crew: they are there between two hours of the day it was made for */
function gamePlan(item, court, game, n, seed, day, size) {
  const p = item.pitch;
  const [x, z] = court ? frame(p, null).world(court.u, court.v) : [p.x, p.z];
  return {
    key: `play:${round(p.x)},${round(p.z)}:${n}`, x, z, r: court ? hypot(court.long || court.hoop.c.long, court.wide || court.hoop.c.wide) / 2 + 2 : p.r,
    state: (clock, sun) => clock.day === day && clock.hour >= game.from && clock.hour < game.to && open(clock, sun, game.lamps),
    * place(put, env) {
      const { scene, spot } = stageOf(p, item.parts, court, game.who, seed, day, env, round(8 + 12 * size + 4 * hash(seed, 14)));
      yield;
      yield* perform(scene, spot, env, seed, put);
    },
  };
}

function* onLanes(p, list, env, seed, put) {
  const f = frame(p, env);
  const heights = new Map();
  for (const [i, a] of list.entries()) {
    if (!heights.has(a.r)) {
      heights.set(a.r, roundTrack(p.straight, a.r).map(([u, v]) => f.ground(u, v) + liftOf(p)));
      yield;
    }
    put(runner(a.role, p, a.r, heights.get(a.r), (a.from + 1) % 1, a.speed, a.stride, seed + i));
    yield;
  }
}

function trackPlan(item, part, day, size, draw, seed) {
  const p = item.pitch;
  const [from, to] = TRACK_HOURS[part];
  return {
    key: `laps:${round(p.x)},${round(p.z)}:${part}`, x: p.x, z: p.z, r: p.r,
    state: (clock, sun) => clock.day === day && clock.hour >= from && clock.hour < to && open(clock, sun, p.lit || size >= STREETS) && bright(clock, sun, true),
    * place(put, env, clock) {
      const { walkers, runners } = onTrack(part, clock, { size, draw });
      yield* onLanes(p, laps({ ...p, seed: seed + part, walkers, runners, cold: cold(day) }), env, seed, put);
    },
  };
}

function sprintPlan(item, game, seed, day) {
  const p = item.pitch;
  return {
    key: `sprint:${round(p.x)},${round(p.z)}`, x: p.x, z: p.z, r: p.r,
    state: (clock, sun) => clock.day === day && clock.hour >= game.from && clock.hour < game.to && open(clock, sun, false),
    * place(put, env) {
      const spot = spotOf(p, env);
      for (const [i, a] of strip({ ...p, seed, runners: 1 + floor(3 * hash(seed, 15)) }).entries()) {
        const [low, high] = [-1, 1].map(e => spot.y(e * a.way, a.v));
        const [x, z] = spot.at(0, a.v);
        const rise = (high - low) / (2 * a.way);
        const yaw = p.yaw + a.yaw;
        if (Math.abs(spot.y(0, a.v) - (low + high) / 2) < .15) put(person(a.role, { x, y: (low + high) / 2, z, sx: rise * Math.sin(yaw), sz: rise * Math.cos(yaw) }, yaw, seed + i, a));
        yield;
      }
    },
  };
}

/** Everything that goes on at a pitch on a day */
export function plansOf(item, clock, size) {
  const p = item.pitch;
  const { day } = clock;
  const { seed, daily } = drawsOf(p.x, p.z, day);
  if (p.kind === 'track') return TRACK_HOURS.map((_, part) => trackPlan(item, part, day, size, daily, seed));
  if (!PLAYED.includes(p.kind)) return [];
  const out = [];
  courtsIn(p).forEach((court, i) => {
    const draw = n => daily(100 * (i + 1) + n);
    const games = [...gamesOf(p.kind, clock, { lit: p.lit, size, draw }), ...(p.kind === 'yard' && p.lineLong >= 27 ? lessonsOf(clock, { size, draw }) : [])];
    games.sort((a, b) => a.from - b.from);
    games.forEach((game, k) => {
      if (k && game.from < games[k - 1].to) return;
      const own = seed + 1000 * i + 37 * k + day;
      out.push(p.kind === 'sprint' ? sprintPlan(item, game, own, day) : gamePlan(item, court, game, `${i}:${k}`, own, day, size));
    });
  });
  return out;
}

export function onPitches(env) {
  const known = new Map(); // pitch -> { day, plans, waits }
  return (x, z, r, clock) => {
    const out = [];
    const near = store.near(x, z, r);
    for (const item of near) {
      let k = known.get(item);
      if (k?.day !== clock.day) known.set(item, k = { day: clock.day, plans: null, waits: 0 });
      if (!k.plans) {
        const size = sizeOf(env, item.x, item.z);
        if (size === null && k.waits++ < PATIENCE) continue;
        k.plans = givesWay(item.pitch, store.near(item.x, item.z, item.r).map(i => i.pitch)) ? [] : plansOf(item, clock, size ?? UNKNOWN);
      }
      for (const plan of k.plans) out.push(plan);
    }
    while (known.size > KEPT) known.delete(known.keys().next().value);
    return out;
  };
}

