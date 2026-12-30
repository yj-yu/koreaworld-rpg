// 승강장 위 한 사람의 움직임. 들어와서(in) 기다리고(wait) 문으로 가서(board) 타고, 내려서(alight) 나간다(out).
//   길은 통로 줄을 따라가다 제자리에서 옆으로 비킨다. 좌표는 layout.js의 (t, o)이고, 승강장이 휘어도 줄이 테두리를 따라간다.
import { inside, lane, usable } from './layout.js';
export const WALK = 1.25, HURRY = 1.9, STEP_IN = 1.5, HIDE_R = 14;
const { abs, atan2, hypot, max, min } = Math;

export function createWalker(id, p, side, state, t, o, extra) { return { id, p, side, state, t, o, yaw: 0, v: WALK * (.9 + .2 * extra.u), moving: false, gone: false, delay: 0, ...extra }; }
// (t, o)로 dt 동안 다가간다. 닿으면 true
function toward(w, t, o, v, dt) {
  const dt0 = t - w.t, do0 = o - w.o, d = hypot(dt0, do0), s = v * dt; w.moving = d > .02;
  // Rotate local movement directly. Subtracting two distant world
  // positions would allocate both points on every walking frame.
  if (w.moving) w.want = atan2(w.p[2] * dt0 - w.p[3] * do0, w.p[3] * dt0 + w.p[2] * do0);
  if (d <= s) { w.t = t; w.o = o; return true; }
  w.t += dt0 / d * s; w.o += do0 / d * s; return false;
}
/** 통로를 따라 (t, o)까지: 멀면 먼저 통로 줄로 가고, 3 m 안에서 제자리로 비킨다 */
export function along(w, t, o, v, dt) {
  if (abs(t - w.t) < 3) return toward(w, t, o, v, dt);
  const next = w.t + Math.sign(t - w.t) * 2.5, l = lane(w.p, w.side, next); toward(w, next, l ?? w.o, v, dt); return false;
}
// 선로를 바라보는 방향
export function facing(w) { return atan2(-w.p[3] * w.side || 0, w.p[2] * w.side || 0); }
const edge = (w, t, d) => inside(w.p, w.side, t, d) ?? w.o;

/** env: { exit 드나드는 t, player [t, o] 또는 null } */
export function stepWalker(w, dt, env) {
  if (w.delay > 0) { w.delay -= dt; w.moving = false; if (w.state === 'alight') w.hidden = true; return; }
  w.hidden = false;
  if (w.state === 'in') { if (along(w, w.spot.t, w.spot.o, w.v, dt)) { w.state = 'wait'; w.moving = false; } }
  else if (w.state === 'wait') { w.moving = false; w.want = facing(w) + (w.u - .5) * .9; }
  else if (w.state === 'board') {
    if (!w.atDoor) w.atDoor = along(w, w.door, edge(w, w.door, .7), HURRY, dt);
    else if (toward(w, w.door, edge(w, w.door, 0) + w.side * (w.step ?? STEP_IN), w.v, dt)) w.gone = true;
  } else if (w.state === 'alight') { if (toward(w, w.door, edge(w, w.door, 1.6), w.v, dt)) w.state = 'out'; }
  else if (w.state === 'out') {
    const to = w.exit ?? env.exit;
    if (along(w, to, lane(w.p, w.side, to) ?? w.o, w.v, dt)) {
      // 보는 사람 바로 앞에서 사라지지 않게 가까우면 먼 쪽 끝까지 더 걷는다
      const q = env.player, m = w.p[4] / 2; if (q && hypot(q[0] - w.t, q[1] - w.o) < HIDE_R && w.exit === undefined) w.exit = usable(w.p, q[0] > 0 ? -m : m); else w.gone = true;
    }
  }
  if (w.want !== undefined) { let d = (w.want - w.yaw) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; w.yaw += max(-5 * dt, min(5 * dt, d)); }
}
/** 기다리던 사람을 가까운 문으로 보낸다. 문마다 한 줄로 1.6초 간격, 내리는 사람이 먼저(FIRST초) */
export const GAP = 1.6, FIRST = 6;
export function sendToDoors(waiting, doors, first = FIRST) {
  const n = new Map();
  for (const w of waiting) {
    let b = null; for (const d of doors) { const v = abs(d.t - w.t) + (n.get(d) || 0) * 2; if (!b || v < b[0]) b = [v, d]; } if (!b) return 0;
    const k = n.get(b[1]) || 0; n.set(b[1], k + 1); w.state = 'board'; w.door = b[1].t; w.atDoor = false; w.delay = first + k * GAP;
  }
  return waiting.length;
}
