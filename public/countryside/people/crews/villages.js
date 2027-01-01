// People of the village itself: the old ones on the platform and in the pavilion on summer afternoons, somebody who sweeps the road in the morning, a walk
// with the wheeled walker, a few children at the entrance waiting for the school bus.
// Seats are those that ../../village has built; before it has found its place nobody sits there.
// ESTIMATED: all shares. Villages with a child of school age are few: one in eight here.
import { hash } from '../../../nature/kit.js';
import { frame } from '../../field/ground.js';
import { groundRange } from '../../village/forms.js';
import * as village from '../../village/index.js';
import { layCommon } from '../../village/plan.js';
import { mats, peppers } from '../../village/season.js';
import { resting, schoolBus, strolling, sweeping } from '../calendar.js';
import { drawsOf, footing, walkway } from '../ground.js';
import { person } from '../tasks.js';

const { floor, hypot, max, min, PI, round } = Math;
const SIT = .7; // share of the platforms and pavilions with somebody on a summer afternoon
const SWEEP = .22; // of the villages on a morning
const STROLL = .3;
const PUPILS = .125;
const LANE = 6; // metres: a wider road is no place for a walker

/** Height of the floor of a pavilion over the highest ground under it, as pavilions.js builds it */
export function floorOf(p) {
  if (p.style === 'round') return .42;
  return p.style === 'jeongja' ? .85 : .42 + .2 * hash(round(p.x) * 7 + round(p.z), 1);
}

/** Places on a platform: two on its edge with their feet on the ground, one or two cross-legged on the boards beside the mat. [role, u, v, yaw, on the boards] */
const PLATFORM = [['sitter', -.55, .1, .5, true], ['percher', .75, .72, 0, false], ['fanner', .35, -.3, -.4, true]];

function* onPlatform(p, put, env, daily, seed, day, hour) {
  if (p.drying && peppers(day, hour)) return; // full of peppers
  const f = frame(p.x, p.z, p.yaw);
  const { high } = groundRange(env.H, p.x, p.z, 1.45);
  const some = 1 + floor(daily(31) * 2.6);
  for (const [k, [role, u, v, yaw, boards]] of PLATFORM.slice(0, some).entries()) {
    const [x, z] = f.at(u, v);
    // on the edge the feet are on the ground, which may lie a little lower than the highest place under the platform
    put(person(role, { x, z, y: high + (boards ? .42 + (mats(day) ? .02 : 0) : 0) }, p.yaw + yaw, seed + k));
    yield;
  }
}

function* inPavilion(p, put, env, daily, seed) {
  const f = frame(p.x, p.z, p.yaw);
  const y = groundRange(env.H, p.x, p.z, p.r).high + floorOf(p);
  const n = 2 + floor(daily(32) * 2.5);
  const [w, d] = [min(p.w * .24, .95), min(p.d * .24, .8)];
  const turn = daily(33) * 2 * PI;
  for (let k = 0; k < n; k++) {
    // a loose circle, everyone looks to its middle
    const a = turn + k / n * 2 * PI + .4 * (daily(34 + k) - .5);
    const [x, z] = f.at(w * Math.sin(a), d * Math.cos(a));
    put(person(['sitter', 'oldman', 'fanner'][floor(daily(38 + k) * 3)], { x, y, z }, p.yaw + a + PI, seed + 10 + k));
    yield;
  }
}

function common(site) {
  const pieces = layCommon(site.place, site.v, site.customs).filter(p => p.kind === 'platform' || p.kind === 'pavilion');
  if (!pieces.length) return [];
  return pieces.map((p, i) => ({
    key: `rest:${site.k}:${i}`, x: p.x, z: p.z, r: 3,
    state: (clock, sun) => drawsOf(p.x, p.z, clock.day).daily(1) < SIT * resting(clock, sun),
    * place(put, env, { day, hour }) {
      const { seed, daily } = drawsOf(p.x, p.z, day);
      yield* p.kind === 'platform' ? onPlatform(p, put, env, daily, seed, day, hour) : inPavilion(p, put, env, daily, seed);
    },
  }));
}

/** Beside the road at the entrance */
function atGate(v) {
  const { gate } = v;
  const f = frame(gate.x, gate.z, gate.yaw);
  const base = { x: gate.x, z: gate.z, r: 6 };
  const plans = [{
    ...base, key: `sweep:${v.key}`,
    state: (clock, sun) => sweeping(clock, sun) && drawsOf(gate.x, gate.z, clock.day).daily(1) < SWEEP,
    * place(put, env, clock) {
      const { seed } = drawsOf(gate.x, gate.z, clock.day);
      for (const side of [1, -1]) {
        const at = walkway(env, f.at(side * 4.5, 1.6), gate.yaw + PI / 2, 2.4);
        yield;
        if (!at) continue;
        put(person('sweeper', at, gate.yaw + PI / 2, seed, { way: 2.4, speed: .14 }));
        return;
      }
    },
  }];
  if (drawsOf(gate.x, gate.z, 0).daily(2) < PUPILS) {
    plans.push({
      ...base, key: `pupils:${v.key}`, state: schoolBus,
      * place(put, env) {
        const { seed, daily } = drawsOf(gate.x, gate.z, 0);
        const n = 1 + floor(daily(3) * 2.4);
        for (let k = 0; k < n; k++) {
          const at = footing(env, f.at((daily(4) < .5 ? -1 : 1) * (1.9 + k * .75), 1.7 + .5 * daily(5 + k)));
          if (at) put(person('pupil', at, gate.yaw + .7 * (daily(8 + k) - .5), seed + k));
          yield;
        }
      },
    });
  }
  return plans;
}

/** The longest straight piece of a narrow lane near the middle of a village: { x, z, yaw, way } on its edge, or null */
export function laneOf(env, v) {
  const found = env.road(v.x, v.z, max(25, v.r * .7));
  if (!found || found.way.w > LANE || found.way.bridge) return null;
  const { pts, w } = found.way;
  let best = null;
  for (let i = 1; i < pts.length; i++) {
    const [[ax, az], [bx, bz]] = [pts[i - 1], pts[i]];
    const l = hypot(bx - ax, bz - az);
    const [x, z] = [(ax + bx) / 2, (az + bz) / 2];
    if (l < 12 || best && l <= best.l || hypot(x - v.x, z - v.z) > v.r + 20) continue;
    best = { l, x, z, yaw: Math.atan2(bx - ax, bz - az) };
  }
  if (!best) return null;
  const off = max(0, w / 2 - .55);
  return { x: best.x + Math.cos(best.yaw) * off, z: best.z - Math.sin(best.yaw) * off, yaw: best.yaw, way: min(9, best.l / 2 - 1.5) };
}

const stroll = (v, lane) => ({
  key: `stroll:${v.key}`, x: lane.x, z: lane.z, r: lane.way,
  state: (clock, sun) => strolling(clock, sun) && drawsOf(v.x, v.z, clock.day).daily(1 + floor(clock.hour / 2)) < STROLL,
  * place(put, env, clock) {
    const at = walkway(env, [lane.x, lane.z], lane.yaw, lane.way, { lane: true });
    if (at) put(person('stroller', at, lane.yaw, drawsOf(v.x, v.z, clock.day).seed, { way: lane.way, speed: .42 }));
  },
});

export function inVillages(env) {
  // The tile already owns the decoded village. A coordinate-keyed cache
  // here would keep the lane's village, including its yards and shared
  // place, alive even after the last seat and the tile had disappeared.
  const plans = new WeakMap();
  const seats = new WeakMap(); // site -> plans
  return (x, z, r) => {
    const out = [];
    for (const v of env.villages.near(x, z, r)) {
      let plan = plans.get(v);
      if (!plan) {
        plan = { gate: atGate(v), walk: null };
        plans.set(v, plan);
      }
      out.push(...plan.gate);
      if (!plan.walk) {
        const lane = laneOf(env, v);
        if (lane) plan.walk = stroll(v, lane);
      }
      if (plan.walk) out.push(plan.walk);
    }
    for (const s of village.sites(null, x, z, r, env)) {
      if (!s.place) continue;
      if (!seats.has(s)) seats.set(s, common(s));
      out.push(...seats.get(s));
    }
    return out;
  };
}
