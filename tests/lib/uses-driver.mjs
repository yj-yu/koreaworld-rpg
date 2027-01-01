// Somebody who knows how to drive takes the course of a driving school: a list of places and headings in the frame of the start line, driven one after the other.
import { ROAD } from '../../public/grounds/training/format.js';
import { local, world } from '../../public/uses/school/course-map.js';

const { PI, abs, atan2, cos, hypot, min, sin } = Math;
const LANE = 1.5;
const AXLE = .3 * 4.7; // metres of the rear axle behind the middle of the car

/** Heading as [du, dv]; back: driven backwards */
function* straight([u0, v0], [u1, v1], back = false) {
  const l = hypot(u1 - u0, v1 - v0);
  const s = back ? -1 : 1;
  for (let d = 0; d < l; d += .05) yield { u: u0 + (u1 - u0) * d / l, v: v0 + (v1 - v0) * d / l, h: atan2(s * (v1 - v0), s * (u1 - u0)), back };
}
/** Round a middle from angle a to b (0 along u, a quarter turn along v). axle: the points are those of the rear axle */
function* turn(cu, cv, r, a, b, back = false) {
  const n = Math.ceil(abs(b - a) * r / .05);
  for (let i = 0; i < n; i++) {
    const t = a + (b - a) * i / n;
    const h = t + (b > a ? PI / 2 : -PI / 2);
    yield { u: cu + r * cos(t), v: cv + r * sin(t), h: back ? h + PI : h, back };
  }
}
const mark = function* (what) { yield { what }; };

/** The whole test on a course with a road across and at least one bay */
export function* path(course) {
  const [l, r, t] = [-ROAD.turn - 1, course.a - ROAD.turn - 1, -course.b];
  const R = ROAD.turn;
  const m = t / 2;
  yield* mark('wait');
  yield* straight([-3.4, LANE], [r - R, LANE]);
  yield* turn(r - R, -R, R + LANE, PI / 2, 0);
  yield* straight([r + LANE, -R], [r + LANE, t + R]);
  yield* turn(r - R, t + R, R + LANE, 0, -PI / 2);
  yield* straight([r - R, t - LANE], [l + R, t - LANE]);
  yield* turn(l + R, t + R, R + LANE, -PI / 2, -PI);
  // left at the junction into the road across
  yield* straight([l - LANE, t + R], [l - LANE, m - 6]);
  yield* turn(l - LANE + 7.5, m - 6, 7.5, -PI, -PI * 1.5);
  // left again into the lane of the first bay, whose way in lies on this side
  const bay = course.bays.map(b => local(course.start, b.x, b.z)[0]).sort((a, b) => a - b)[0];
  yield* straight([l - LANE + 7.5, m + LANE], [bay - 5, m + LANE]);
  yield* turn(bay - 5, m + LANE - 5, 5, PI / 2, 0);
  // the middle of the lane is at u = bay; the bay itself opens towards +u at v = middle of its piece
  const mid = m - ROAD.half - 6.3;
  const q = 4;
  yield* straight([bay, m + LANE - 5], [bay, mid - q - AXLE]);
  yield* mark('gear');
  // backwards round the corner, then straight back until the wheels are on the line
  const rear = function* (list, back) { for (const p of list) yield { ...p, u: p.u + cos(p.h) * AXLE, v: p.v + sin(p.h) * AXLE, back }; };
  yield* rear(turn(bay + q, mid - q, q, PI, PI / 2, true), true);
  yield* rear(straight([bay + q, mid], [bay + 1.75 + 3.8, mid], true), true);
  yield* mark('park');
  yield* rear(straight([bay + 1.75 + 3.8, mid], [bay + q, mid]), false);
  yield* rear(turn(bay + q, mid + q, q, -PI / 2, -PI), false);
  // out ahead, then along the road across to its other end
  yield* rear(straight([bay, mid + q], [bay, m - 4.6]), false);
  yield* rear(turn(bay + 6, m - 4.6, 6, PI, PI / 2), false);
  yield* straight([bay + 6 + AXLE, m + 1.4], [r - 8.5, m + LANE]);
  // right at the junction, down and round to the start
  yield* turn(r - 8.5, m + LANE + 7, 7, -PI / 2, 0);
  yield* straight([r - LANE, m + LANE + 7], [r - LANE, -R]);
}

/** Moves the car of a game along the path. slow: m/s where nothing asks for more. advance(dt, what the driver sees) once a frame; hand: whether the parking brake is on */
export function driver(course, car, { speed = 4.2, fast = 6.6 } = {}) {
  const steps = [...path(course)];
  let i = 0;
  let v = 0;
  let wait = 0;
  let stopped = false;
  const D = {
    hand: false, done: false,
    advance(dt, { hill, line = null, alarm = false, inFast = false, go = true }) {
      const s = steps[i];
      if (!steps[i + 1]) {
        D.done = true;
        car.speed = 0;
        return;
      }
      if (s.what) {
        v = 0;
        car.speed = 0;
        wait += dt;
        D.hand = s.what === 'park' && wait > .3;
        if (wait > (s.what === 'wait' ? 0 : 1.2) && (s.what !== 'wait' || go)) {
          i++;
          wait = 0;
          D.hand = false;
        }
        const p = steps[Math.min(i, steps.length - 1)];
        if (p.u !== undefined) place(p);
        else if (steps[i + 1]) place(steps[i + 1]);
        return;
      }
      let want = s.back ? 1.2 : inFast ? fast : speed;
      if (hill !== null && hill !== undefined && !stopped && hill > 2) {
        want = 0;
        wait += dt;
        if (wait > 2) stopped = true;
      }
      if (alarm) want = 0;
      if (line !== null) want = min(want, Math.max(0, line - .8));
      v = want < .15 ? 0 : v + Math.max(-9 * dt, min(3 * dt, want - v));
      let d = v * dt + (D.left || 0);
      while (d >= .05 && steps[i + 1] && !steps[i].what) {
        i++;
        d -= .05;
      }
      D.left = d;
      if (steps[i].what) return;
      car.speed = s.back ? -v : v;
      place(steps[i]);
    },
  };
  function place(p) {
    const [x, z] = world(course.start, p.u, p.v);
    car.pos.set(x, car.pos.y, z);
    // [du, dv] of the course as a way of the world, and the car of the game drives towards (-sin yaw, -cos yaw)
    const [ax, az] = world(course.start, p.u + cos(p.h), p.v + sin(p.h));
    car.yaw = atan2(-(ax - x), -(az - z));
  }
  place(steps[1]);
  return D;
}
