// A museum visit uses the ordinary walking collider, even on the landing
// between the stairs and the door. Never move the visitor through a wall.
import { activityStarts, visitor } from '../lib/visitor.js';

const manual = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];

export function guest(K) {
  const st = K.G().st, choice = activityStarts.get(st), here = visitor(K);
  return () => here() && activityStarts.get(st) === choice;
}

export function follow(K, path, done) {
  const g = K.G(), { st, keys } = g, here = guest(K);
  if (st.exhibitWalk || !here() || !K.onFoot() || st.bike && (!st.parkBike?.() || st.bike)) return;
  let i = 0, best = Infinity, stalled = 0;

  function stop() {
    if (st.exhibitWalk === forward) st.exhibitWalk = null;
    done();
    return false;
  }
  function active() {
    return here() && K.onFoot() && !st.bike && !g.modalOpen && !globalThis.document?.hidden;
  }
  function forward(dt) {
    if (!active() || manual.some(k => keys?.has(k))) return stop();
    const pos = st.pos;
    while (i < path.length) {
      const [x, z] = path[i], d = Math.hypot(pos.x - x, pos.z - z);
      if (d < .12) { i++; best = Infinity; stalled = 0; continue; }
      if (d < best - .035) { best = d; stalled = 0; }
      else stalled += dt;
      if (stalled > 1) return stop();
      const turn = Math.atan2(pos.x - x, pos.z - z) - st.camYaw;
      const angle = Math.atan2(Math.sin(turn), Math.cos(turn)), step = 6 * dt;
      st.camYaw += Math.max(-step, Math.min(angle, step));
      return Math.abs(angle) <= step;
    }
    return stop();
  }
  st.exhibitWalk = forward;
  return { stop, active };
}
