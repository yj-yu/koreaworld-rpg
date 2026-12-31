// Walking on the trail: between the rails, up and down its steps. Pure numbers, without page or THREE.
import { DECK, roof } from './rock.js';
import { railTop } from './trail.js';
const { atan2, ceil, cos, hypot, max, min, PI, sin } = Math;
const PACE = 1.9, HURRY = 3.8, EDGE = DECK - .24;
export const SEGMENT = 48; // metres of trail after which the cave is moved instead of the walker (room.js)

export const createWalker = R => ({ s: 2.2, u: 0, x: R.side(2.2, 0)[0], y: R.y(2.2), z: R.side(2.2, 0)[1], yaw: R.yaw(2.2), back: 0, far: 2.2, vy: 0, grounded: true, held: false });

/** forward and right -1..1 as the camera at camYaw sees them. -> metres walked */
export function walk(R, c, dt, forward, right, camYaw, hurry, jump = false) {
  if (jump && !c.held && c.grounded) { c.vy = 7; c.grounded = false; }
  c.held = jump;
  const onRail = c.grounded && Math.abs(c.u) > EDGE;
  const distance = advance(R, c, dt, forward, right, camYaw, hurry, c.grounded && !onRail ? EDGE : DECK);
  const floor = R.y(c.s);
  if (c.grounded && !onRail) { c.y = floor; return distance; }

  // Integrate from the previous feet, including a standing jump. Keep the
  // visitor within the trail even when they clear the top of the barrier.
  const next = c.y + (c.vy - 10 * dt) * dt;
  let support = floor, ceiling = floor + max(0, roof(R, c.s, c.u) - 1.7);
  if (Math.abs(c.u) > EDGE) {
    const top = railTop(R, c.s);
    if (top > floor && top <= ceiling && (onRail || max(next, c.y) >= top)) {
      support = top;
    } else {
      c.u = Math.sign(c.u) * EDGE;
      [c.x, c.z] = R.side(c.s, c.u);
      ceiling = floor + max(0, roof(R, c.s, c.u) - 1.7);
    }
  }
  c.grounded = next <= support || ceiling <= support || onRail && support > floor;
  c.y = c.grounded ? support : min(ceiling, next);
  c.vy = c.grounded ? 0 : c.vy - 20 * dt;
  if (next > ceiling) c.vy = min(0, c.vy);
  return distance;
}

function advance(R, c, dt, forward, right, camYaw, hurry, limit) {
  const size = hypot(forward, right);
  if (size < .1) return 0;
  const a = camYaw + PI - atan2(right, forward), slope = Math.abs(R.y(min(R.L, c.s + .5)) - R.y(max(0, c.s - .5)));
  const v = (hurry ? HURRY : PACE) * min(1, size) * (1 - .45 * min(1, slope)) * (R.h(c.s) < 1.8 ? .4 : 1), n = max(1, ceil(v * dt / .12)), s0 = c.s;
  for (let i = 0; i < n; i++) {
    const [s, u] = R.find(c.x + sin(a) * v * dt / n, c.z + cos(a) * v * dt / n, c.s);
    c.s = max(.6, min(R.L - .6, s));
    c.u = max(-limit, min(limit, u));
    [c.x, c.z] = R.side(c.s, c.u);
  }
  c.far = max(c.far, c.s);
  let turn = a - c.yaw;
  turn -= 2 * PI * Math.round(turn / (2 * PI));
  c.yaw += turn * min(1, dt * 11);
  return Math.abs(c.s - s0);
}
/** Which stretch of the trail the walker is in, with some reluctance to change */
export function segmentOf(s, now) {
  const k = Math.floor(s / SEGMENT), at = s - now * SEGMENT;
  return at < -4 || at > SEGMENT + 4 ? k : now;
}
