// The life of one flock: at the roost, in the field or on the way. The clock says where it wants to be (calendar.js); a flight of motion.js brings it there.
import { KINDS, ROUTINE } from './species.js';
import { CLOUD, FIELD, ROOST, draw, placeAt } from './calendar.js';
import { centre, flight, holdUntil } from './motion.js';
import { flying, resting, spread } from './layout.js';

const AGO = 1e5;
const FOREVER = 1e6;
const ALARM = 240; // seconds that a flock stays away from somebody who came too close

/** kind, birds, places: [[x, z], [x, z]] roost and field, wet: whether each is water, index: number in its site, share: 0 to 1, among the first or the last to go */
export function createFlock({ kind, birds, places, wet, index, share }) {
  const K = KINDS[kind];
  return {
    kind, K, birds, places, wet, share, index,
    radius: spread(K, birds),
    slots: resting(K, birds, index + 1),
    air: flying(K, birds, index + 1),
    levels: [0, 0], spots: [null, null], // of surface.js
    side: ROOST, // where it is or is flying to
    began: 0, way: null, back: false, scared: -FOREVER, seen: -1, looked: 0, // range and time of the last look at its ground
  };
}

const point = (f, side) => [f.places[side][0], f.levels[side], f.places[side][1]];
const isUp = (f, now) => f.way !== null && now - f.began < f.way.end + 8;

/** Sets a flock down on a side without a flight */
export function place(f, side, now) {
  f.side = side;
  f.back = side === ROOST;
  f.way = flight(f.K, point(f, 1 - side), point(f, side));
  f.began = now - AGO;
}

/** Starts a flight to a side, or a cloud that has not decided yet when it ends */
function leave(f, side, now, hold) {
  const from = f.side;
  f.back = from === FIELD;
  f.way = flight(f.K, point(f, from), point(f, side), {
    circle: f.K.circle || 0, hold, side: draw(f.index, Math.floor(now / 60)) < .5 ? -1 : 1, turn: 6.28 * draw(f.index, 3),
  });
  f.began = now;
  f.side = side;
}

/**
 * One look at a flock, twice a second. clock: { hour, sun, tide }, person: [x, z]. now: seconds.
 * jump: the clock was moved or the flock is new, so it is simply where it belongs. Answers true when its numbers changed.
 */
export function think(f, clock, person, now, jump) {
  const { K } = f;
  let want = placeAt(ROUTINE[f.kind], f.share, clock.hour, clock.sun, clock.tide);
  if (jump) {
    if (want === CLOUD) {
      place(f, ROOST, now);
      leave(f, FIELD, now - 60, FOREVER);
    } else {
      place(f, want, now);
    }
    return true;
  }
  const s = now - f.began;
  if (f.way.hold === FOREVER) { // the cloud is up: it goes on when the time has come, but never at once
    if (want === CLOUD || s < K.hold) return false;
    holdUntil(f.way, s + 1);
    return true;
  }
  if (isUp(f, now)) return false;
  const near = side => Math.hypot(f.places[side][0] - person[0], f.places[side][1] - person[1]) - f.radius;
  if (near(f.side) < K.wary && near(1 - f.side) > near(f.side)) {
    f.scared = now;
    leave(f, 1 - f.side, now, K.circle ? 15 : 0);
    return true;
  }
  if (now - f.scared < ALARM) return false;
  if (want === CLOUD) {
    if (f.side !== ROOST) return false;
    leave(f, FIELD, now, FOREVER);
    return true;
  }
  if (want === f.side || near(want) < K.wary) return false;
  leave(f, want, now, K.circle ? K.hold : 0);
  return true;
}

/** The levels of a place changed: a flight that is under way keeps its shape and ends at the new height */
export function relevel(f, side, level) {
  if (Math.abs(f.levels[side] - level) < .005) return;
  f.levels[side] = level;
  if (!f.way) return;
  const from = f.back ? FIELD : ROOST;
  if (side === from) f.way.y = level;
  f.way.rise = f.levels[1 - from] - f.levels[from];
}

/** Seconds of the flight for the shader. Long after the end nothing changes any more */
export const elapsed = (f, now) => Math.min(now - f.began, f.way.end + 60);
/** Middle of the flock now, for the choice of detail */
export const middle = (f, now) => centre(f.way, elapsed(f, now));
