// How a driver uses the pedals, and how drivers differ. Loaded outside the main bundle by src/traffic/index.js. Until it arrives the
// traffic manager follows its target speed directly, as before.
// Origin: the ideas (jerk-limited pedals with an emergency bypass, a free-road taper, a seeded temper, headway and place in the lane)
// come from studying the cars of https://bikenyc.netlify.app/. The code, the numbers for Seoul and the fit to our target-speed traffic
// are our own. No code, places, art or names were copied.
// All constants are estimates, not measurements of Korean drivers.
const { min, max, imul } = Math;

export const EASE = {
  up: 4,          // 1/s, how firmly the throttle closes the last of the speed difference
  jerkUp: 8,      // m/s^3, foot going down on the throttle
  jerkOff: 12,    // m/s^3, foot coming off either pedal
  jerkDown: 60,   // m/s^3, ordinary braking. A softer foot fell behind the target and then had to brake harder
  calm: 3.4,      // m/s^2, the most an unhurried brake asks for. Above it the brake is an emergency and acts at once
  brake: 12,      // 1/s, brake gain on the speed error (the previous rule)
  roll: 1.8, last: 4.5, // the final roll to a stop: under 1.8 m/s the car stops at 4.5 m/s^2 within .36 m, inside every standing gap
};

const hash = (n, k) => {
  let h = imul(n + 1, 374761393) ^ imul(k, 668265263);
  h = imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
};
// The mean of two draws keeps most people near the middle.
const bell = (n, k) => (hash(n, k) + hash(n, k + 7)) * .5;

// n: the agent's fixed number. pace: share of the usual free speed. gap: share of the usual speed allowed per metre of gap, so a
// smaller value keeps a longer distance. side: metres off
// the lane centre. Buses and lorries never go over: they carry speed limiters.
export function temper(n, heavy = false) {
  const p = bell(n, 1);
  return {
    pace: heavy ? .94 + .06 * p : .92 + .15 * p,
    gap: (heavy ? .8 : .84) + .3 * (p * .5 + bell(n, 3) * .5),
    side: heavy ? 0 : (bell(n, 5) - .5) * .5,
    patience: 3.5 + 4 * hash(n, 9),
  };
}

// One step of the pedals. d is the driver's own record (createDriving), v the speed now, to the target from the traffic rules, launch the
// vehicle's best acceleration. Returns the new speed.
export function pedal(d, v, to, dt, launch) {
  // Somebody else set the speed (a spawn, a crash, a tow): start from a neutral foot.
  let a = d.v === v ? d.a : 0;
  if (to >= v) {
    // The way is clear again: the brake lets go at once, only the last of a gentle one eases out. Easing out of a hard brake kept
    // braking for a second and a half after the reason was gone, and expressway traffic fell to half its speed.
    const want = min(launch, (to - v) * EASE.up);
    a = max(a, -1);
    a = a < 0 ? min(want, a + EASE.jerkOff * dt) : want > a ? min(want, a + EASE.jerkUp * dt) : want;
  } else {
    // A small error is only the lag behind a smooth approach. A large one needs the brake now.
    let need = (to - v) * EASE.brake;
    if (v < EASE.roll) need = max(need, -EASE.last);
    a = a > need && need > -EASE.calm ? max(need, min(a, 0) - EASE.jerkDown * dt) : need;
  }
  v = max(0, a < 0 && to < v ? max(to, v + a * dt) : v + a * dt);
  d.a = a;
  return d.v = v;
}

// A lane has to leave this much beside the body before anyone wanders off its centre.
const ROOM = .45, LANE = 2.9;

// lorries and plant, as in public/carjack/street-traffic.js
const HEAVY = new Set(['truck', 'container', 'mixer', 'dump', 'tow', 'crane', 'excav', 'garbage', 'sweeper']);

const heavy = ag => ag.isBus || ag.hw || ag.len >= 6.5 || HEAVY.has(ag.kind);
export const temperOf = (agents, ag) => temper(agents.indexOf(ag), heavy(ag));

export function createDriving(agents) {
  const drivers = new Map();
  const of = ag => {
    let d = drivers.get(ag);
    if (!d) drivers.set(ag, d = { ...temperOf(agents, ag), a: 0, v: NaN, held: 0, seen: null, k: 0 });
    return d;
  };
  // Metres off the lane centre. Only where the painted lanes are wide enough on both sides. A single lane keeps to its centre, since
  // the other way starts beside it.
  function side(ag, e, s, laneCount, laneOffset) {
    const o = of(ag).side, n = laneCount(e);
    // Leaning away from somebody (manners.js): as far as the own lane allows, 20 cm inside its lines
    if (ag.shy && e.c <= 3) {
      const w = n < 2 ? 3 : Math.abs(laneOffset(e, ag.lane + (ag.lane ? -1 : 1), ag.wid, s) - laneOffset(e, ag.lane, ag.wid, s));
      return ag.shy * min(1, max(0, (w - ag.wid) * .5 - .2));
    }
    if (!o || n < 2 || ag.wid + 2 * ROOM > LANE || e.c > 3) return 0;
    const at = laneOffset(e, ag.lane, ag.wid, s), next = ag.lane + (ag.lane ? -1 : 1);
    return Math.abs(laneOffset(e, next, ag.wid, s) - at) < LANE ? 0 : o;
  }
  // Stopped behind a vehicle. When the one ahead stands for no reason of the road (a passenger at the door, a parcel), the
  // driver behind sounds the horn after their own patience. Never for a red light or a jam: then the car ahead is itself held.
  function dawdle(ag, dt, jam, honk, px, pz) {
    const d = of(ag), w = ag._wr, m = ag.motion;
    if (w !== d.seen) { d.seen = w; d.held = 0; }
    if (jam || !w?.motion || w.isBus || w.sr || w.police || w.motion[1] > .3) { d.held = 0; return false; }
    const idle = w.motion[2] > 0 || w.hl && w.hl.t > 0;
    if (!idle) { d.held = 0; return false; }
    d.held += dt;
    if (d.held < d.patience || ag.honkCd > 0) return false;
    d.held = -2 - 6 * hash(agents.indexOf(ag), 11 + d.k++ % 5);
    ag.honkCd = 9 + 16 * hash(agents.indexOf(ag), 17 + d.k);
    honk(Math.hypot(m[4] - px, m[6] - pz), m[4], m[6]);
    return true;
  }
  return { of, side, dawdle, pedal: (ag, sp, dt, launch) => pedal(of(ag), ag.motion[1], sp, dt, launch) };
}
