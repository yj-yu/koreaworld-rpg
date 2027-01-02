// The player's hands in the street. do() walks the last step to a thing, turns to it, puts the hand on the very spot and says
// when it is there, so that sound, words and money follow the touch and not the key. react() lays a short movement over whatever
// the body is doing. Movement keys always win: they let go at once. The realistic body draws it (people/player.js, `at` and
// `over`); the earlier body only walks and turns. Reaching distances and times are estimates.
import { gameDay } from '../lib/game-day.js';

const { hypot, max, min, atan2, sin, cos, exp, PI, abs } = Math;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const wrap = a => a - 2 * PI * Math.round(a / (2 * PI));
export const WALK = 1.25, REACH = .32, BACK = .30;          // m/s for the last steps, seconds for the hand to get there and back

// The game supplies a live reader. Some scenes already have the weather object.
export const shopWeather = g => typeof g.weather === 'function' ? g.weather() : g.weather;

// A disposable umbrella lasts for this game day, including a ride or a second visit.
// Keep the receipt intact while the player opens and closes the umbrella.
export function shopUmbrella(ctx, modes, person) {
  const { st, G = () => globalThis.__game } = ctx;
  const store = 'seoulworld-rpg.life.v1';
  let cold, held, open;
  function read() {
    try { return JSON.parse(localStorage.getItem(store) || '{}'); } catch {}
  }
  function paid() {
    const g = G(), world = g?.manifest?.worldId, id = person();
    if (!world || !id) return;
    const entry = [world, id, gameDay()], state = g.life?.state;
    if (state) { cold = null; state.umbrella = entry; g.life.save?.(); return; }
    // The till can open before life.js. Leave unrelated and unreadable saves alone.
    cold = { world, id, entry };
    const sv = read();
    if (sv && typeof sv === 'object' && !Array.isArray(sv)) {
      sv.umbrella = entry;
      try { localStorage.setItem(store, JSON.stringify(sv)); } catch {}
    }
  }
  function outside() {
    if (st.mode !== 'walk' || st.seat || st.bike || st.swimP || st.doing || st.home?.active ||
        st.inCar || !modes?.includes(shopWeather(ctx)?.mode)) return null;
    const g = G(), world = g?.manifest?.worldId;
    if (!world || g.traffic?.riding) return null;
    const id = person(), state = g.life?.state;
    if (state) cold = null;
    else if (cold?.world !== world || cold.id !== id) cold = { world, id, entry: read()?.umbrella };
    const entry = state ? state.umbrella : cold.entry;
    if (!Array.isArray(entry) || entry[0] !== world || entry[1] !== id || entry[2] !== gameDay()) return null;
    const goods = st.hands;
    if (open && goods === held) return open;
    const pole = goods?.find(h => h.need === 'umbrella-closed');
    if (!pole && (goods?.length > 1 || goods?.[0]?.grip === 'both')) return null;
    const side = pole?.side || (goods?.[0]?.side === 'L' ? 'R' : 'L');
    const canopy = { key: side + 'umbrella', do: 'umbrella', side, need: 'umbrella', colour: '#2b3a55' };
    held = goods;
    open = pole ? goods.map(h => h === pole ? canopy : h) : goods?.length ? [...goods, canopy] : [canopy];
    return open;
  }
  return { paid, outside };
}

export function createHands({ st, keys, velVec, coll, G = () => globalThis.__game }) {
  const P = st.pos; let job = null, act = null, load = null;          // job: hands on something. act: a passing movement
  const moving = () => MOVE.some(k => keys.has(k));          // the stick of a phone sets the same keys

  // ---- passing movements. They end by themselves and never take the place of something that holds the body.
  function react(name, { arg = null, side = 'R', seconds = 1, over = true, still = false } = {}) {
    if (st.mode !== 'walk' || st.seat || st.swimP?.climb != null || st.doing && st.doing !== act?.doing && st.doing !== load) return false;
    act = { left: seconds, doing: { do: name, arg, side, over, still, fresh: true } }; st.doing = act.doing; return true;
  }

  // What the arms do for as long as something is carried. It gives way to everything else and comes back by itself.
  function carry(name, { arg = null, side = 'R', only } = {}) {
    // A previous activity can end after the next item is already in hand.
    if (only && load?.arg !== only) return;
    if (load && st.doing === load) st.doing = null;
    load = name ? { do: name, arg, side, over: true, still: false } : null;
  }
  function carrying() {
    if (!load) return; const free = st.mode === 'walk' && !st.seat && !job; if (st.doing === load) { if (!free) st.doing = null; } else if (free && !st.doing) st.doing = load;
  }

  // Turns to somebody on the spot, as one does when a talk begins. Walking off ends it.
  let facing = null;
  function look(at) { facing = { at, left: .9 }; }
  function facingStep(dt) {
    if (!facing) return; const { at } = facing, dx = at.x - P.x, dz = at.z - P.z;
    if ((facing.left -= dt) <= 0 || moving() || st.mode !== 'walk' || st.seat || st.bike || hypot(dx, dz) > 6 || hypot(velVec.x, velVec.z) > .4) { facing = null; return; }
    turn(atan2(dx, dz), dt, 7);
  }

  // ---- hands on a thing
  // point: { x, y, z } in the world, or a function that gives it. away: how far from it the feet stop. stand: { x, z } instead of
  // that. facing: { x, z } or a yaw. other, tap: more points. touch(): the moment of contact. push: metres pressed in, times: how
  // often. until(): true lets go. hold: seconds to stay. A tap counts on contact.
  // mustFinish counts only a complete release. valid() can revoke the job during travel or contact.
  function start(name, point, o = {}) {
    if (st.mode !== 'walk' || st.seat || job || !st.onGround) return Promise.resolve(false);
    const at = typeof point === 'function' ? point : () => point, p = at();
    if (!p || !(hypot(p.x - P.x, p.z - P.z) <= 5)) return Promise.resolve(false);
    // A stale offer must not dismount a rider. Only the rental can release its own walking hook.
    if (st.parkBike && (o.valid && !o.valid() || !st.parkBike()) || st.bike) return Promise.resolve(false);
    drop();
    const doing = { do: name, side: o.side || 'R', still: true, arg: { k: 0, palm: o.palm, fingers: o.fingers, hand: o.hand, via: o.via, push: 0, ...o.arg }, at: null, fresh: true };
    return new Promise(done => { job = { o, at, doing, done, phase: 'walk', t: 0, k: 0, touched: false, best: Infinity, stuck: 0 }; st.seat = control; });
  }
  function end(ok) { const j = job; if (!j) return; job = null; if (st.seat === control) st.seat = null; j.done(ok); }

  function target(j) {
    const p = j.at(), o = j.o, s = o.stand; if (s) return s; const d = hypot(P.x - p.x, P.z - p.z) || 1, away = o.away ?? .52;
    return { x: p.x + (P.x - p.x) / d * away, z: p.z + (P.z - p.z) / d * away };
  }
  function face(j) { const f = j.o.facing, p = j.at(); return typeof f === 'number' ? f : f ? atan2(f.x - P.x, f.z - P.z) : atan2(p.x - P.x, p.z - P.z); }
  const turn = (to, dt, rate = 9) => { const d = wrap(to - st.yaw); st.yaw += d * (1 - exp(-rate * dt)); return abs(d); };

  // walking.js asks this instead of the keys while a hand is on its way
  function control(dt) {
    const j = job; if (!j || st.mode !== 'walk') { end(false); if (st.seat === control) st.seat = null; return false; }
    // A timed activity must reach the end of the movement. A normal tap
    // still counts as soon as the hand touches its target.
    if (j.o.valid && !j.o.valid()) { end(false); return false; }
    if (moving() && (j.o.mustFinish || !(j.phase === 'hold' && j.t < .08))) {
      j.o.walkAway?.();
      end(!j.o.mustFinish && j.touched);
      return false;
    }
    j.t += dt; let vx = 0, vz = 0; const person = G()?.getPerson?.();
    if (j.phase === 'walk') {
      const s = target(j), dx = s.x - P.x, dz = s.z - P.z, d = hypot(dx, dz);
      if (d > .05 && j.t < 3.2 && j.stuck < .35) {
        const v = min(WALK, .35 + d * 2.6, .5 + j.t * 5); vx = dx / d * v; vz = dz / d * v; P.x += vx * dt; P.z += vz * dt; if (!j.o.own) coll?.push?.(P, .30, P.y + .5);
        // the last half metre is walked turned to the thing, before that ahead
        turn(d > .55 ? atan2(dx, dz) : face(j), dt, 8); if (d > j.best - .1 * dt) j.stuck += dt; else { j.best = d; j.stuck = 0; }
      } else if (turn(face(j), dt, 11) < .16 || j.t > 4) { const p = j.at(); if (hypot(p.x - P.x, p.z - P.z) > (j.o.away ?? .52) + .75 && !j.o.stand) { end(false); return false; } j.phase = 'reach'; j.t = 0; }
    } else {
      turn(face(j), dt, 11);
      if (j.phase === 'reach') { j.k = min(1, j.t / (j.o.reach ?? REACH)); if (j.k >= 1) { j.phase = 'hold'; j.t = 0; j.touched = true; j.o.touch?.(j.doing); if (j.o.sound) globalThis.__koopSfx?.cue?.(j.o.sound, j.o.gain ?? .4, P.x, P.z); } }
      else if (j.phase === 'hold') {
        const times = j.o.times || 1, long = j.o.hold ?? .22 * times; if (j.o.push) j.doing.arg.push = j.o.push * max(0, sin(min(1, j.t / long) * PI * times)) ** 2;
        j.o.move?.(j.doing, j.t); if (j.t >= long && (!j.o.until || j.o.until() || j.t > 60)) { j.phase = 'back'; j.t = 0; }
      } else { j.k = max(0, 1 - j.t / (j.o.back ?? BACK)); if (!j.k) { end(true); } }
    }
    if (!j.o.own) j.doing.arg.k = j.k; j.doing.at = j.phase === 'walk' ? null : { point: j.at(), ...j.o.points };
    const g = G()?.surfaceAt?.(P.x, P.z, P.y, 1.2); if (Number.isFinite(g) && abs(g - P.y) < .6) P.y = g;
    velVec.set(vx, 0, vz); st.vy = 0; st.onGround = true; if (person) { person.position.copy(P); person.rotation.set(0, st.yaw, 0); }
    if (vx || vz) st.walkPhase += dt * hypot(vx, vz) * 1.7; st.onWalk?.(person, !!(vx || vz), dt); return true;
  }
  Object.defineProperty(control, 'doing', { get: () => (job && job.phase !== 'walk' ? job.doing : null) });

  function drop() { if (act && st.doing === act.doing) st.doing = null; act = null; }
  function step(dt) {
    if (job?.o.mustFinish && st.seat !== control) end(false);
    facingStep(dt);
    if (act && ((act.left -= dt) <= 0 || st.doing !== act.doing || st.mode !== 'walk' || st.seat)) drop();
    carrying();
  }
  return { do: start, react, look, carry, step, stop: () => { end(false); drop(); }, get busy() { return !!job; }, /* standing in or on the thing itself */ get within() { return !!job?.o.own; }, get reacting() { return act?.doing.do || ''; } };
}

// ---- things in the street: where the hand goes, in the thing's own metres (x to its left when it is looked at from behind, z out
// of its front), read off the models in public/models. stand: where the feet are.
export const THINGS = {
  drink: { do: 'drink_tap', at: [0, .655, .10], tap: [0, .985, -.05], stand: [0, .47], hold: 2.4, side: 'L', reach: .55, back: .45, cue: ['puddle', .10] },
  post: { do: 'use_at', at: [.12, 1.09, .22], stand: [.05, .72], hand: 'pinch', via: 'index', palm: [-.3, -.9, .1], push: .05, hold: .5, cue: ['switch', .25] },
  locker: { do: 'use_at', at: [.43, 1.36, .27], stand: [.34, .78], push: .025, times: 4, hold: 1.1, cue: ['kiosk_tap', .35] },
  bell: { do: 'use_at', at: [.13, 1.27, .47], stand: [.05, .98], push: .02, hold: .45, cue: ['kiosk_tap', .3] },
  game: { do: 'use_at', at: [.05, .76, .12], stand: [0, .66], hand: 'pinch', via: 'index', palm: [-.2, -.95, 0], push: .02, hold: .5, cue: ['switch', .3] },
};
// a thing's own point in the world. c: a candidate of streetPropsNear
export const spotOf = (c, [x, y, z]) => ({ x: c.px + cos(c.yaw) * x + sin(c.yaw) * z, y: c.y + y, z: c.pz - sin(c.yaw) * x + cos(c.yaw) * z });

// Exercise bars and plates, by the model. hands: L, R as somebody on the spot sees them.
export const GYM = {
  'park-pull-up-bar': { do: 'pull_up', stand: [-.67, 0], turn: 0, L: [-.44, 2.07, 0], R: [-.90, 2.07, 0], beat: 2.2, times: 4 },
  'park-parallel-bars': { do: 'dip', stand: [0, 0], turn: PI / 2, L: [.05, 1.21, -.32], R: [.05, 1.21, .32], beat: 1.7, times: 5 },
  'seoul-park-waist-twister': { do: 'waist', stand: [0, .17], turn: PI, L: [-.27, 1.03, -.25], R: [.27, 1.03, -.25], lift: .17, seconds: 7 },
  'park-situp-bench': { do: 'sit_up', stand: [.56, -.12], turn: PI, seat: [0, .52, -.02], bar: [0, .69, -.47], beat: 2.5, times: 6, on: 1.5, off: 1.2 },
};
