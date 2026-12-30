// Basketball at one basket: where its ring and board are, what a throw is worth, and the flight of the ball against them. Pure.
//   READ from the drawing of the court (public/grounds/pitches/gear/courts.js, marks/courts.js), which follows FIBA: ring at 3.05 m, 45 cm wide, board 1.8 x 1.05 m,
//   free throw line 5.8 m from the end line, three point line at 6.75 m, all but the ring's size scaled with a smaller court.
//   Ball of size 7: 75 to 77 cm round. ESTIMATED: what it keeps at each bounce, how high it is let go, the help.
import { ball, bounce, floor, fly, onRing, speedTo, touch } from './flight.js';
import { BASKET } from '../../grounds/pitches/marks/courts.js';

const { atan2, cos, hypot, max, sin, PI } = Math;
export const RADIUS = .121;
export const RING = { high: 3.05, r: .225, thick: .01 };
const BOARD = { low: 2.9, high: 3.95, half: .9 };
export const LET_GO = 1.87;       // metres over the floor: where the hands of the grown-ups of the game are then (moves.js)
const KEEP = { floor: .77, ring: .55, board: .7 };
export const SPEED = [3.5, 11.5]; // m/s of an empty and a full meter
// a little help, as a hand has it that has thrown before: radians beside the ring and share of the meter within which it is given, and the share of the error that is left
const HELP = { within: .16, left: .3, power: .07 };

/** court: as courtsOf() of the pitch lists it. way: 1 at +u of the court, -1 at the other end. All places in the world, [x, z] */
export function hoopOf(pitch, court, way) {
  const k = court.wide / 15;
  const [s, c] = [sin(pitch.yaw), cos(pitch.yaw)];
  const at = (a, b) => {
    const [u, v] = court.turned ? [court.u - b, court.v + a] : [court.u + a, court.v + b];
    return [pitch.x + c * u + s * v, pitch.z - s * u + c * v];
  };
  const end = court.long / 2;
  const in_ = max(.6, k);
  const [ring, board, foot, mid] = [way * (end - BASKET * in_), way * (end - (BASKET - .375) * in_), way * (end + .6), 0].map(a => at(a, 0));
  const l = hypot(mid[0] - board[0], mid[1] - board[1]) || 1;
  const out = [(mid[0] - board[0]) / l, (mid[1] - board[1]) / l]; // from the board into the court
  return { ring, board, foot, out, side: [-out[1], out[0]], k, wide: court.wide, basket: BASKET * in_ };
}

/** A place from the basket: { far (from the middle of the ring), along (from the end line into the court), across } */
export function placeFrom(hoop, x, z) {
  const [dx, dz] = [x - hoop.ring[0], z - hoop.ring[1]];
  return { far: hypot(dx, dz), along: dx * hoop.out[0] + dz * hoop.out[1] + hoop.basket, across: dx * hoop.side[0] + dz * hoop.side[1] };
}

/** 'free' at the free throw line, 'three' behind the three point line, else 'two' */
export function lineAt(hoop, x, z) {
  const { far, along, across } = placeFrom(hoop, x, z);
  const { k } = hoop;
  if (along >= 5.8 * k - .05 && along < 5.8 * k + .8 && Math.abs(across) < 1.8 * k) return 'free';
  return far > 6.75 * k || Math.abs(across) > hoop.wide / 2 - .9 * k ? 'three' : 'two';
}
export const WORTH = { free: 1, two: 2, three: 3 };

const wrap = a => atan2(sin(a), cos(a));

/** The way a throw goes. yaw: where the player looks, 0 along +z, a quarter turn along +x */
export function aimed(hoop, x, z, yaw) {
  const to = atan2(hoop.ring[0] - x, hoop.ring[1] - z);
  const off = wrap(yaw - to);
  return Math.abs(off) < HELP.within ? to + off * HELP.left : yaw;
}

/** The angle with which a throw from there needs the least speed, and a little more */
export const angleFrom = (far, up = RING.high - LET_GO) => PI / 4 + atan2(up, far) / 2 + .06;
/** Share of the meter that goes through the middle of the ring */
export function needed(far) {
  const v = speedTo(far, RING.high - LET_GO, angleFrom(far));
  return (v - SPEED[0]) / (SPEED[1] - SPEED[0]);
}

/** p: from where [x, y, z], y of the floor below: ground */
export function shoot(hoop, x, ground, z, yaw, power) {
  const far = hypot(hoop.ring[0] - x, hoop.ring[1] - z);
  const [angle, way] = [angleFrom(max(1, far)), aimed(hoop, x, z, yaw)];
  const off = power - needed(max(1, far));
  const v = SPEED[0] + (SPEED[1] - SPEED[0]) * (Math.abs(off) < HELP.power ? power - off * (1 - HELP.left) : power);
  const b = ball(RADIUS, [x, ground + LET_GO, z], [sin(way) * cos(angle) * v, sin(angle) * v, cos(way) * cos(angle) * v]);
  return Object.assign(b, { in: false, rim: 0, glass: 0 });
}

/** ringY: height of the ring in the world, ground: of the floor. Answers what happened in this time: 'in', 'rim', 'board', 'floor' or '' */
export function step(b, hoop, ringY, ground, dt) {
  let what = '';
  const ring = [hoop.ring[0], ringY, hoop.ring[1]];
  const foot = ringY - RING.high;
  fly(b, dt, (_, before) => {
    if (!b.in && before[1] >= ringY && b.p[1] < ringY && hypot(b.p[0] - ring[0], b.p[2] - ring[2]) < RING.r) {
      b.in = true;
      b.v = [b.v[0] * .25, b.v[1] * .5, b.v[2] * .25]; // the net takes hold of it
      what = 'in';
    }
    if (!b.in && touch(b, onRing(b.p, ring, RING.r), RING.thick, KEEP.ring) > .3) {
      b.rim++;
      what ||= 'rim';
    }
    // the board: a thin plate across the way out
    const d = (b.p[0] - hoop.board[0]) * hoop.out[0] + (b.p[2] - hoop.board[1]) * hoop.out[1];
    const e = (b.p[0] - hoop.board[0]) * hoop.side[0] + (b.p[2] - hoop.board[1]) * hoop.side[1];
    if (Math.abs(d) < b.r + .025 && Math.abs(e) < BOARD.half && b.p[1] > foot + BOARD.low && b.p[1] < foot + BOARD.high) {
      const from = (before[0] - hoop.board[0]) * hoop.out[0] + (before[2] - hoop.board[1]) * hoop.out[1] >= 0 ? 1 : -1;
      const n = [hoop.out[0] * from, 0, hoop.out[1] * from];
      const back = b.r + .025 - d * from;
      b.p[0] += n[0] * back;
      b.p[2] += n[2] * back;
      if (bounce(b, n, KEEP.board) > .3) {
        b.glass++;
        what ||= 'board';
      }
    }
    if (floor(b, ground, KEEP.floor, .03) > .6) what ||= 'floor';
  });
  return what;
}
