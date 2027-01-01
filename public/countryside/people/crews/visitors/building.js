// Hands on the building sites of public/grounds/construction, all with helmet and vest: somebody at the gate who guides the lorries, steel fixers on the raft and on the
// slab made last, formwork carried from its stack, a welder at the frames of a hall, the surveyor with a level, the signaller below the crane. At noon they rest at the offices.
// Rules: every tower crane has a signaller of its own (산업안전보건기준에 관한 규칙, article 146), somebody guides machines where people may be hit (article 200).
// Hours, Sundays, wind and rain: ../../visitors/hours.js. ESTIMATED: how many are at each thing, so that a site has some ten to twenty in sight.
import { hash } from '../../../../nature/kit.js';
import { footprint } from '../../../../grounds/construction/format.js';
import { seat } from '../../../../grounds/construction/parts.js';
import { store } from '../../../../grounds/construction/real.js';
import { STOREY } from '../../../../grounds/construction/rules.js';
import { frame } from '../../../field/ground.js';
import { walkway } from '../../ground.js';
import { person } from '../../tasks.js';
import { building } from '../../visitors/hours.js';
import { clearRound } from './clear.js';
import { once, planAt, standing } from './place.js';

const { floor, PI } = Math;
const UNEVEN = .4; // a building site is no lawn

/** First of some places [u, v, turn] round a thing that is free, taken by a role */
function* first(site, put, env, role, places, seed, margin = .5) {
  const f = frame(site.x, site.z, site.yaw);
  const clear = clearRound(site);
  for (const [u, v, turn] of places) {
    const at = f.at(u, v);
    yield;
    if (!clear(...at, margin)) continue;
    const a = standing(env, role, at, site.yaw + turn, seed, { uneven: UNEVEN });
    if (!a) continue;
    put(a);
    return true;
  }
  return false;
}

/** On a level surface of the thing itself: a raft, a slab. rows: [role, u, v, turn] */
function* on(site, put, env, rows, up, seed) {
  const f = frame(site.x, site.z, site.yaw);
  const at = seat(site, { ground: (u, v) => env.H(...f.at(u, v)) }, env, site.long, site.wide, 6);
  yield;
  if (!at) return;
  for (const [k, [role, u, v, turn]] of rows.entries()) {
    const [x, z] = f.at(u, v);
    put(person(role, { x, y: at.y + up, z }, site.yaw + turn, seed + k));
  }
}

const CREWS = {
  /** Before the leaf that is shut, or within the gate */
  * gate(site, put, env, { seed }) {
    const half = site.long / 2;
    yield* first(site, put, env, 'guide', [[-half * .7, 1.2, 0], [-half - 1.2, 1.2, 0], [-half * .6, -1.6, PI / 2], [-half * .3, -3, PI / 2]], seed, .4);
  },
  * rebar(site, put, env, { seed, daily }) {
    yield* first(site, put, env, 'steelman', [[4 * (daily(2) - .5), 1.8, PI], [2, -1.8, 0]], seed);
    if (daily(3) < .4) yield* first(site, put, env, 'foreman', [[-5.2, 1.2, 2], [5.2, -1, -1]], seed + 1);
  },
  * forms(site, put, env, { seed, daily }) {
    const f = frame(site.x, site.z, site.yaw);
    const clear = clearRound(site);
    for (const side of daily(2) < .5 ? [1, -1] : [-1, 1]) {
      const way = 3;
      const good = [-way, 0, way].every(t => clear(...f.at(t, side * 2.5)));
      const at = good && walkway(env, f.at(0, side * 2.5), site.yaw + PI / 2, way);
      yield;
      if (!at) continue;
      put(person('bearer', at, site.yaw + PI / 2, seed, { way, speed: .7 }));
      return;
    }
  },
  * raft(site, put, env, { seed, daily }) {
    const mat = site.long * .3; // the part that is still a mat of bars, as surface.js lays it
    const n = 2 + floor(daily(2) * 3);
    const rows = Array.from({ length: n }, (_, k) => ['steelman', site.long / 2 - mat * (.2 + .6 * daily(3 + k)), ((k + .5) / n - .5) * (site.wide - 1.6), 2 * PI * daily(8 + k)]);
    yield* on(site, put, env, rows, .82, seed);
  },
  /** On the slab that is made now, between the bars of the next columns and off the core */
  * frame(site, put, env, { seed, daily }) {
    if (site.built === site.floors) return;
    const { long, wide } = site;
    const rows = [['steelman', long * .28, wide * (.3 * daily(2) - .15), 2], ['steelman', long * .28 - 2.2, wide * (.3 * daily(3) - .15), -1], ['foreman', long * .4 - .6, wide * .22, PI + 1]];
    yield* on(site, put, env, rows.slice(0, 1 + floor(daily(4) * 3)), site.built * STOREY.frame, seed);
  },
  * hall(site, put, env, { seed, daily }) {
    if (site.built > 2) return;
    const n = Math.min(8, Math.max(2, Math.round(site.long / 8))); // frames, as frame.js sets them
    const u = (floor(daily(2) * (n + 1)) / n - .5) * (site.long - .5);
    const side = daily(3) < .5 ? -1 : 1;
    // on the floor of the hall at the foot of a column, whose edge may stand over the ground outside
    yield* on(site, put, env, [['welder', u + (u > 0 ? -.3 : .3), side * (site.wide / 2 - .72), side > 0 ? 0 : PI]], .12, seed);
  },
  * excavator(site, put, env, { seed, daily }) {
    // beyond the reach of its bucket, some 6.6 m round the middle of the tracks, whichever way it swings
    if (daily(2) < .6) yield* first(site, put, env, 'guide', [[-5.4, 5.2, 2.4], [5.4, 5.2, -2.4], [-5.6, -6.8, .8]], seed);
  },
  * dump(site, put, env, { seed }) { yield* first(site, put, env, 'guide', [[-3.4, -5.2, .3], [3.4, -5.2, -.3], [-2.9, 4.6, 2.6]], seed); },
  * pit(site, put, env, { seed, daily }) {
    const [a, b] = [site.long / 2 + 2, site.wide / 2 + 2];
    yield* first(site, put, env, 'surveyor', [[-a * .5, b, PI / 2], [a * .5, -b, -PI / 2], [a, 0, 0]], seed, .8);
    if (daily(2) < .5) yield* first(site, put, env, 'foreman', [[a * .4, b, PI], [-a * .4, -b, 0]], seed + 1);
  },
  * heads(site, put, env, { seed }) { yield* first(site, put, env, 'surveyor', [[0, site.wide / 2 + 2.4, PI], [site.long / 2 + 2.4, 0, -PI / 2], [0, -site.wide / 2 - 2.4, 0]], seed, .8); },
  * crane(site, put, env, { seed, daily }) {
    const turn = 2 * PI * daily(2);
    const places = [0, 1, 2, 3, 4, 5, 6].map(k => {
      const a = turn + k * .9;
      return [8.5 * Math.sin(a), 8.5 * Math.cos(a), a + PI];
    });
    yield* first(site, put, env, 'rigger', places, seed);
  },
  * office(site, put, env, { seed, daily }) {
    if (daily(2) < .5) yield* first(site, put, env, 'foreman', [[(daily(3) - .5) * site.count * 2, 5, .4]], seed);
  },
};
const SHARE = { gate: .55, rebar: .3, forms: .3, raft: .7, frame: .55, hall: .5, excavator: .45, dump: .4, pit: .5, heads: .5, crane: .5, office: .5 };
const HIGH = new Set(['crane', 'frame', 'hall']);

/** The break: in a row on the ground before the containers, one still on their feet */
function* rest(site, put, env, { seed, daily }) {
  const f = frame(site.x, site.z, site.yaw);
  const clear = clearRound(site);
  const n = 2 + floor(daily(5) * 3);
  const front = footprint(site)[1] / 2 + (site.floors > 1 ? 1.9 : 1.1);
  for (let k = 0; k < n; k++) {
    const at = f.at((k - (n - 1) / 2) * 1.05, front + .3 * hash(seed, k, 241));
    const a = clear(...at) && standing(env, k === n - 1 ? 'builder' : 'resting', at, site.yaw + (k === n - 1 ? PI : .5 * (daily(7 + k) - .5)), seed + k, { uneven: UNEVEN });
    if (a) put(a);
    yield;
  }
}

const plansOf = once(site => {
  const crew = CREWS[site.kind];
  if (!crew) return [];
  const steel = HIGH.has(site.kind);
  const plans = [planAt(site, 'site', Math.min(site.r, 30), (clock, sun) => (building(clock, sun, { steel }) === 'work' ? SHARE[site.kind] : 0), (put, env, clock, draws) => crew(site, put, env, draws))];
  if (site.kind === 'office') plans.push(planAt(site, 'break', site.r + 3, (clock, sun) => (building(clock, sun) === 'break' ? .8 : 0), (put, env, clock, draws) => rest(site, put, env, draws)));
  return plans;
});

export const onSites = (x, z, r) => store.near(x, z, r).flatMap(plansOf);
