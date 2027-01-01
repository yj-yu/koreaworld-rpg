// People who go along a way and stay at its end: monks in file, those who strike, those who sweep. Nothing is allocated while they walk.
import { wayOf } from '../places.js';

/** A way with lengths: at(s, to) writes x, z and heading of the place s metres along */
export function measure(points) {
  const far = [0];
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return {
    length: far.at(-1),
    at(s, to) {
      let i = 1;
      while (i < points.length - 1 && far[i] < s) i++;
      const a = points[i - 1];
      const b = points[i];
      const k = Math.max(0, Math.min(1, (s - far[i - 1]) / (far[i] - far[i - 1] || 1)));
      to.x = a[0] + (b[0] - a[0]) * k;
      to.z = a[1] + (b[1] - a[1]) * k;
      to.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
      return to;
    },
  };
}
export const routeOf = (temple, name) => { const line = wayOf(temple, name); return line?.length > 1 ? measure(line) : null; };

/** The short way round between two headings */
export const bend = d => ((d + Math.PI * 3) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

const TURN = 5; // how fast somebody turns round
const FAN = 4; // metres before the end at which they part for their places

/** One person of a group. back: metres behind the first of the group. ring: goes on round after round. place: { x, z, yaw } of its own at the end of the way: metres
 *  beside the last point, and where it looks there */
export function createWalker(route, { back = 0, speed = 1, ring = false, place = null } = {}) {
  const w = {
    x: 0, z: 0, yaw: 0, want: 0, going: false, step: 0, s: 0, goal: 0, stay: false, // stay: is to be seen at the end of the way
    get there() { return !ring && w.s >= route.length - .02; },
    get home() { return w.s <= .02; }, // in the house, also while waiting for the ones ahead
    get seen() { return ring ? w.goal > 0 : !w.home && (!w.there || w.stay); },
    /** 0: back to the start, 1: to the end. now: be there at once, short: but this many metres before it */
    send(goal, now = false, short = 0) {
      w.goal = goal;
      if (!now) return;
      w.s = goal ? Math.max(0, route.length - short) : 0;
      stand();
      w.face = place && w.there ? place.yaw : w.want;
    },
    move(dt) {
      const before = w.s;
      if (ring) { if (w.goal) w.s = (w.s + speed * dt) % route.length; } else {
        // the first goes at once, the others keep their distance behind them on both ways
        w.hold = w.goal === w.toward ? Math.max(0, w.hold - dt) : back / speed;
        w.toward = w.goal;
        if (!w.hold) w.s = Math.max(0, Math.min(route.length, w.s + (w.goal ? speed : -speed) * dt));
      }
      w.going = w.s !== before;
      if (w.going) {
        stand();
        w.step += speed * dt;
      }
    },
    hold: 0, toward: 0,
    /** Heading that follows the way smoothly */
    turn(dt) {
      const aim = !w.going && w.there && place ? place.yaw : w.want;
      w.face += bend(aim - w.face) * Math.min(1, dt * TURN);
      return w.face;
    },
    face: 0,
  };
  /** Puts the person where w.s is */
  function stand() {
    route.at(w.s, w);
    if (place) {
      const k = Math.max(0, Math.min(1, 1 - (route.length - w.s) / FAN));
      w.x += place.x * k;
      w.z += place.z * k;
    }
    if (!w.goal && !ring) w.yaw += Math.PI;
    w.want = w.yaw;
  }
  stand();
  w.face = w.want;
  return w;
}
